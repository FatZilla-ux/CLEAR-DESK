"""Shared pytest fixtures for Haq Finder backend tests."""

from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.pack_loader import PackRegistry

REPO_ROOT = Path(__file__).resolve().parents[2]
PACKS_DIR = REPO_ROOT / "packs"


@pytest.fixture()
def registry() -> PackRegistry:
    return PackRegistry(PACKS_DIR)


@pytest.fixture()
def svmcm_scheme(registry: PackRegistry):
    pack = registry.get_pack("wb_students")
    assert pack is not None
    return next(s for s in pack.schemes if s.scheme_id == "wb_svmcm")


@pytest.fixture()
def test_settings(tmp_path: Path) -> Settings:
    return Settings(
        app_env="test",
        sarvam_mode="mock",
        sarvam_api_key="super-secret-never-leak",
        database_path=tmp_path / "test.db",
        audio_cache_dir=tmp_path / "audio_cache",
        packs_dir=PACKS_DIR,
        session_ttl_hours=24,
        rate_limit_per_ip_per_min=100,
        rate_limit_per_session_per_min=50,
        daily_spend_cap_inr=50.0,
        max_audio_upload_bytes=1024 * 1024,
        max_image_upload_bytes=1024 * 1024,
    )


@pytest.fixture()
def client(test_settings: Settings) -> TestClient:
    app = create_app(test_settings)
    with TestClient(app) as tc:
        yield tc
