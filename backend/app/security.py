"""Security controls: session tokens, rate limiting, spend cap, and upload guards."""

from __future__ import annotations

import hashlib
import hmac
import secrets
import threading
import time
from collections import defaultdict, deque

from fastapi import HTTPException, status

ALLOWED_AUDIO_CONTENT_TYPES = {
    "audio/wav",
    "audio/x-wav",
    "audio/wave",
    "audio/mpeg",
    "audio/mp3",
    "audio/mp4",
    "audio/m4a",
    "audio/x-m4a",
    "audio/webm",
    "audio/ogg",
    "audio/aac",
}

ALLOWED_IMAGE_CONTENT_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
}


def generate_session_token() -> str:
    """Create a cryptographically random URL-safe bearer token."""
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    """Hash a session token with SHA-256 before storing in SQLite."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def verify_token(provided_token: str | None, stored_hash: str) -> bool:
    """Constant-time verification of a session bearer token."""
    if not provided_token:
        return False
    return hmac.compare_digest(hash_token(provided_token), stored_hash)


def extract_bearer_token(authorization_header: str | None) -> str | None:
    if not authorization_header:
        return None
    parts = authorization_header.strip().split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    token = parts[1].strip()
    return token or None


class SlidingWindowRateLimiter:
    """In-memory sliding window limiter keyed by IP address or session ID."""

    def __init__(self, window_seconds: int = 60) -> None:
        self.window_seconds = window_seconds
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, key: str, max_requests: int) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            bucket = self._buckets[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many requests. Please wait a moment and try again.",
                )
            bucket.append(now)

    def reset(self) -> None:
        with self._lock:
            self._buckets.clear()


def enforce_spend_cap(daily_spend_inr: float, daily_cap_inr: float, estimated_cost_inr: float) -> None:
    """Block paid API calls once the backend daily spend cap would be exceeded."""
    if daily_cap_inr <= 0 and estimated_cost_inr > 0:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Voice service spend cap is reached for today. Please continue using text or tap choices.",
        )
    if estimated_cost_inr > 0 and (daily_spend_inr + estimated_cost_inr) > daily_cap_inr:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Daily voice credit limit reached. Please continue using text or tap choices.",
        )


def validate_upload(
    *,
    content_type: str | None,
    payload: bytes,
    allowed_types: set[str],
    max_bytes: int,
    label: str,
) -> None:
    """Validate upload MIME type and byte size before in-memory processing."""
    normalized = (content_type or "").split(";", 1)[0].strip().lower()
    if normalized not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Unsupported {label} file type '{normalized or 'unknown'}'.",
        )
    if len(payload) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Uploaded {label} file is empty.",
        )
    if len(payload) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Uploaded {label} exceeds maximum allowed size of {max_bytes} bytes.",
        )
