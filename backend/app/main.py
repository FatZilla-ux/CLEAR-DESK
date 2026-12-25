"""FastAPI application entrypoint for Haq Finder."""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware

from .api.v1 import router as v1_router
from .config import Settings, get_settings
from .db import Database
from .pack_loader import PackRegistry
from .security import SlidingWindowRateLimiter
from .services.sarvam_client import build_sarvam_client


def create_app(settings: Settings | None = None) -> FastAPI:
    cfg = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        app.state.db.purge_expired_sessions()
        yield

    app = FastAPI(
        title="ClearDesk API",
        version="0.1.0",
        description="Deterministic eligibility checker and voice-guided helper (Sarvam Year-End Hackathon).",
        lifespan=lifespan,
    )

    app.state.settings = cfg
    app.state.db = Database(cfg.resolved_path(cfg.database_path))
    app.state.registry = PackRegistry(cfg.resolved_path(cfg.packs_dir))
    app.state.sarvam_client = build_sarvam_client(cfg)
    app.state.ip_limiter = SlidingWindowRateLimiter(window_seconds=60)
    app.state.session_limiter = SlidingWindowRateLimiter(window_seconds=60)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @app.get("/", include_in_schema=False)
    def root() -> dict[str, str]:
        return {"service": "ClearDesk API", "status": "ok"}

    @app.head("/", include_in_schema=False)
    def root_head() -> Response:
        return Response(status_code=200)

    app.include_router(v1_router)
    return app


app = create_app()
