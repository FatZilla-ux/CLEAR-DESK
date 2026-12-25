"""Backend configuration loaded strictly from environment variables."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

REPO_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Runtime settings for the Haq Finder API.

    SARVAM_API_KEY is read only on the backend and must never be returned to
    clients or exposed through EXPO_PUBLIC_ variables.
    """

    model_config = SettingsConfigDict(
        env_file=REPO_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_env: Literal["development", "staging", "production", "test"] = "development"
    sarvam_mode: Literal["mock", "live"] = "mock"
    sarvam_api_key: str = Field(default="", repr=False)

    database_path: Path = REPO_ROOT / "backend" / "data" / "haq_finder.db"
    audio_cache_dir: Path = REPO_ROOT / "backend" / "data" / "audio_cache"
    packs_dir: Path = REPO_ROOT / "packs"

    session_ttl_hours: int = Field(default=24, ge=1, le=72)
    rate_limit_per_ip_per_min: int = Field(default=60, ge=1)
    rate_limit_per_session_per_min: int = Field(default=20, ge=1)
    daily_spend_cap_inr: float = Field(default=50.0, ge=0.0)

    max_audio_upload_bytes: int = Field(default=5 * 1024 * 1024, ge=1024)
    max_image_upload_bytes: int = Field(default=5 * 1024 * 1024, ge=1024)
    max_audio_seconds: int = Field(default=30, ge=1, le=30)

    cors_allowed_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:8081,http://localhost:19006,http://localhost:3000"
    )

    sarvam_stt_model: str = "saaras:v4"
    sarvam_llm_model: str = "sarvam-105b-conversations"
    sarvam_tts_model: str = "bulbul:v4-flash"
    sarvam_tts_voice: str = ""

    enable_p2_document_check: bool = False

    def resolved_path(self, path: Path) -> Path:
        return path if path.is_absolute() else (REPO_ROOT / path).resolve()

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.cors_allowed_origins.split(",") if o.strip()]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
