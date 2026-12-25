"""SQLite storage layer following Section 4 of the Haq Finder PRD.

Tables:
- sessions: id, token_hash, pack_id, language, step, pending_confirmation_json, created_at, expires_at
- answers: session_id, field, value_json, confirmed_at (deleted with session via ON DELETE CASCADE)
- audio_cache: cache_key, message_id, language, voice, file_path, created_at (fixed app messages only)
- usage_log: id, created_at, service, units, estimated_cost_inr (no personal data)

No user audio recordings, transcripts, Aadhaar numbers, or document images are stored.
"""

from __future__ import annotations

import json
import sqlite3
from collections.abc import Generator
from contextlib import contextmanager
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any


SCHEMA_SQL = """
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL,
    pack_id TEXT NOT NULL,
    language TEXT NOT NULL,
    step INTEGER NOT NULL DEFAULT 0,
    pending_confirmation_json TEXT,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS answers (
    session_id TEXT NOT NULL,
    field TEXT NOT NULL,
    value_json TEXT NOT NULL,
    confirmed_at TEXT NOT NULL,
    PRIMARY KEY (session_id, field),
    FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS audio_cache (
    cache_key TEXT PRIMARY KEY,
    message_id TEXT NOT NULL,
    language TEXT NOT NULL,
    voice TEXT NOT NULL,
    file_path TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS usage_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,
    service TEXT NOT NULL,
    units REAL NOT NULL,
    estimated_cost_inr REAL NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_usage_log_created_at ON usage_log(created_at);
"""


def utc_now() -> datetime:
    return datetime.now(UTC)


def format_ts(dt: datetime) -> str:
    return dt.astimezone(UTC).isoformat()


def parse_ts(raw: str) -> datetime:
    dt = datetime.fromisoformat(raw)
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=UTC)


class Database:
    """Thin, synchronous SQLite repository safe for FastAPI threadpool usage."""

    def __init__(self, db_path: Path) -> None:
        self.db_path = db_path
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self.init_schema()

    @contextmanager
    def connect(self) -> Generator[sqlite3.Connection, None, None]:
        conn = sqlite3.connect(self.db_path, timeout=10.0)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON;")
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def init_schema(self) -> None:
        with self.connect() as conn:
            conn.executescript(SCHEMA_SQL)

    def purge_expired_sessions(self, now: datetime | None = None) -> int:
        ref = format_ts(now or utc_now())
        with self.connect() as conn:
            cur = conn.execute("DELETE FROM sessions WHERE expires_at <= ?", (ref,))
            return cur.rowcount

    def create_session(
        self,
        *,
        session_id: str,
        token_hash: str,
        pack_id: str,
        language: str,
        ttl_hours: int,
        now: datetime | None = None,
    ) -> dict[str, Any]:
        created = now or utc_now()
        expires = created + timedelta(hours=ttl_hours)
        with self.connect() as conn:
            conn.execute(
                """
                INSERT INTO sessions (id, token_hash, pack_id, language, step, pending_confirmation_json, created_at, expires_at)
                VALUES (?, ?, ?, ?, 0, NULL, ?, ?)
                """,
                (session_id, token_hash, pack_id, language, format_ts(created), format_ts(expires)),
            )
        return {
            "id": session_id,
            "token_hash": token_hash,
            "pack_id": pack_id,
            "language": language,
            "step": 0,
            "pending_confirmation": None,
            "created_at": created,
            "expires_at": expires,
        }

    def get_session(self, session_id: str) -> dict[str, Any] | None:
        with self.connect() as conn:
            row = conn.execute("SELECT * FROM sessions WHERE id = ?", (session_id,)).fetchone()
        if row is None:
            return None
        expires_at = parse_ts(row["expires_at"])
        if expires_at <= utc_now():
            self.delete_session(session_id)
            return None
        pending = (
            json.loads(row["pending_confirmation_json"])
            if row["pending_confirmation_json"]
            else None
        )
        return {
            "id": row["id"],
            "token_hash": row["token_hash"],
            "pack_id": row["pack_id"],
            "language": row["language"],
            "step": row["step"],
            "pending_confirmation": pending,
            "created_at": parse_ts(row["created_at"]),
            "expires_at": expires_at,
        }

    def delete_session(self, session_id: str) -> bool:
        with self.connect() as conn:
            cur = conn.execute("DELETE FROM sessions WHERE id = ?", (session_id,))
            return cur.rowcount > 0

    def set_pending_confirmation(self, session_id: str, pending: dict[str, Any] | None) -> None:
        payload = json.dumps(pending, ensure_ascii=False) if pending is not None else None
        with self.connect() as conn:
            conn.execute(
                "UPDATE sessions SET pending_confirmation_json = ? WHERE id = ?",
                (payload, session_id),
            )

    def save_answer(self, session_id: str, field: str, value: Any, step: int) -> None:
        now = format_ts(utc_now())
        with self.connect() as conn:
            conn.execute(
                """
                INSERT INTO answers (session_id, field, value_json, confirmed_at)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(session_id, field) DO UPDATE SET
                    value_json = excluded.value_json,
                    confirmed_at = excluded.confirmed_at
                """,
                (session_id, field, json.dumps(value, ensure_ascii=False), now),
            )
            conn.execute(
                "UPDATE sessions SET step = ?, pending_confirmation_json = NULL WHERE id = ?",
                (step, session_id),
            )

    def get_answers(self, session_id: str) -> dict[str, Any]:
        with self.connect() as conn:
            rows = conn.execute(
                "SELECT field, value_json FROM answers WHERE session_id = ?",
                (session_id,),
            ).fetchall()
        return {row["field"]: json.loads(row["value_json"]) for row in rows}

    def delete_last_answer(self, session_id: str, new_step: int) -> str | None:
        """Remove the most recently saved answer so users can go back and edit."""
        with self.connect() as conn:
            row = conn.execute(
                """
                SELECT field FROM answers
                WHERE session_id = ?
                ORDER BY confirmed_at DESC, rowid DESC
                LIMIT 1
                """,
                (session_id,),
            ).fetchone()
            if row is None:
                return None
            field = str(row["field"])
            conn.execute(
                "DELETE FROM answers WHERE session_id = ? AND field = ?",
                (session_id, field),
            )
            conn.execute(
                "UPDATE sessions SET step = ?, pending_confirmation_json = NULL WHERE id = ?",
                (max(new_step, 0), session_id),
            )
            return field

    def get_audio_cache(self, cache_key: str) -> dict[str, Any] | None:
        with self.connect() as conn:
            row = conn.execute(
                "SELECT * FROM audio_cache WHERE cache_key = ?",
                (cache_key,),
            ).fetchone()
        return dict(row) if row is not None else None

    def put_audio_cache(
        self,
        *,
        cache_key: str,
        message_id: str,
        language: str,
        voice: str,
        file_path: str,
    ) -> None:
        with self.connect() as conn:
            conn.execute(
                """
                INSERT INTO audio_cache (cache_key, message_id, language, voice, file_path, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(cache_key) DO UPDATE SET
                    file_path = excluded.file_path,
                    created_at = excluded.created_at
                """,
                (cache_key, message_id, language, voice, file_path, format_ts(utc_now())),
            )

    def log_usage(self, *, service: str, units: float, estimated_cost_inr: float) -> None:
        """Record aggregate API usage without storing any personal data or transcripts."""
        with self.connect() as conn:
            conn.execute(
                """
                INSERT INTO usage_log (created_at, service, units, estimated_cost_inr)
                VALUES (?, ?, ?, ?)
                """,
                (format_ts(utc_now()), service, float(units), float(estimated_cost_inr)),
            )

    def get_daily_spend_inr(self, now: datetime | None = None) -> float:
        ref = (now or utc_now()).astimezone(UTC)
        day_start = ref.replace(hour=0, minute=0, second=0, microsecond=0)
        with self.connect() as conn:
            row = conn.execute(
                "SELECT COALESCE(SUM(estimated_cost_inr), 0.0) AS total FROM usage_log WHERE created_at >= ?",
                (format_ts(day_start),),
            ).fetchone()
        return float(row["total"]) if row is not None else 0.0
