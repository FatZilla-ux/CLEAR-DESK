"""Versioned REST API routes matching Section 2 of the Haq Finder PRD."""

from __future__ import annotations

import base64
import secrets
from datetime import date
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, Header, HTTPException, Request, Response, status
from fastapi.responses import JSONResponse
from pydantic import ValidationError

from ..assistant_guard import check_user_question, sanitize_assistant_reply
from ..config import Settings
from ..db import Database
from ..demo_profiles import DEMO_PROFILES, list_demo_summaries
from ..messages import resolve_approved_message
from ..pack_loader import PackRegistry
from ..rule_engine import (
    coerce_answer_value,
    evaluate_scheme,
    get_next_question,
    question_to_view,
)
from ..schemas import (
    AnswerRequest,
    AnswerResponse,
    AskRequest,
    AskResponse,
    BackResponse,
    CreateSessionRequest,
    CreateSessionResponse,
    DeleteSessionResponse,
    DemoProfileSummary,
    DemoSessionRequest,
    DemoSessionResponse,
    DocumentCheckResponse,
    HealthResponse,
    Language,
    LoadedPack,
    PackSummary,
    PendingConfirmation,
    PublicAskRequest,
    QuestionDefinition,
    SpeakRequest,
    SpeakResponse,
)
from ..security import (
    ALLOWED_AUDIO_CONTENT_TYPES,
    ALLOWED_IMAGE_CONTENT_TYPES,
    SlidingWindowRateLimiter,
    enforce_spend_cap,
    extract_bearer_token,
    generate_session_token,
    hash_token,
    validate_upload,
    verify_token,
)
from ..services.sarvam_client import (
    SarvamClientProtocol,
    SarvamServiceError,
    compute_audio_cache_key,
    estimate_stt_cost_inr,
    estimate_tts_cost_inr,
)

router = APIRouter()


def get_settings_dep(request: Request) -> Settings:
    return request.app.state.settings


def get_db_dep(request: Request) -> Database:
    return request.app.state.db


def get_registry_dep(request: Request) -> PackRegistry:
    return request.app.state.registry


def get_sarvam_dep(request: Request) -> SarvamClientProtocol:
    return request.app.state.sarvam_client


def get_ip_limiter_dep(request: Request) -> SlidingWindowRateLimiter:
    return request.app.state.ip_limiter


def get_session_limiter_dep(request: Request) -> SlidingWindowRateLimiter:
    return request.app.state.session_limiter


def _client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def _enforce_ip_limit(
    request: Request,
    settings: Settings,
    ip_limiter: SlidingWindowRateLimiter,
) -> None:
    ip_limiter.check(f"ip:{_client_ip(request)}", settings.rate_limit_per_ip_per_min)


def _require_authenticated_session(
    session_id: str,
    authorization: str | None,
    db: Database,
    settings: Settings,
    session_limiter: SlidingWindowRateLimiter,
) -> dict[str, Any]:
    session = db.get_session(session_id)
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found or expired.",
        )
    token = extract_bearer_token(authorization)
    if not verify_token(token, session["token_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing session token.",
        )
    session_limiter.check(f"session:{session_id}", settings.rate_limit_per_session_per_min)
    return session


def _find_question(loaded_pack: LoadedPack, question_id: str) -> QuestionDefinition | None:
    for q in loaded_pack.pack.questions:
        if q.id == question_id:
            return q
    return None


def _evaluate_pack(
    loaded_pack: LoadedPack,
    answers: dict[str, Any],
    language: Language,
    *,
    as_of: date | None = None,
):
    return [
        evaluate_scheme(scheme, answers, language, as_of=as_of)
        for scheme in loaded_pack.schemes
    ]


@router.head("/health", include_in_schema=False)
def health_head() -> Response:
    return Response(status_code=200)


@router.get("/health", response_model=HealthResponse, tags=["system"])
def health(
    settings: Settings = Depends(get_settings_dep),
    db: Database = Depends(get_db_dep),
    registry: PackRegistry = Depends(get_registry_dep),
) -> HealthResponse:
    return HealthResponse(
        status="ok",
        sarvam_mode=settings.sarvam_mode,
        packs_loaded=registry.pack_count,
        daily_spend_inr=round(db.get_daily_spend_inr(), 4),
        daily_spend_cap_inr=settings.daily_spend_cap_inr,
    )


@router.get("/v1/packs", response_model=list[PackSummary], tags=["packs"])
def list_packs(
    request: Request,
    language: Language = "en",
    settings: Settings = Depends(get_settings_dep),
    registry: PackRegistry = Depends(get_registry_dep),
    ip_limiter: SlidingWindowRateLimiter = Depends(get_ip_limiter_dep),
) -> list[PackSummary]:
    _enforce_ip_limit(request, settings, ip_limiter)
    summaries: list[PackSummary] = []
    for loaded in registry.list_packs():
        lang: Language = language if language in loaded.pack.supported_languages else "en"
        summaries.append(
            PackSummary(
                pack_id=loaded.pack.pack_id,
                title=loaded.pack.title.get(lang),
                description=loaded.pack.description.get(lang),
                state=loaded.pack.state,
                target_group=loaded.pack.target_group,
                supported_languages=loaded.pack.supported_languages,
                version=loaded.pack.version,
                last_checked=loaded.pack.last_checked,
                scheme_count=len(loaded.schemes),
            )
        )
    return summaries


@router.get("/v1/demo-profiles", response_model=list[DemoProfileSummary], tags=["demo"])
def get_demo_profiles(
    request: Request,
    settings: Settings = Depends(get_settings_dep),
    ip_limiter: SlidingWindowRateLimiter = Depends(get_ip_limiter_dep),
) -> list[DemoProfileSummary]:
    _enforce_ip_limit(request, settings, ip_limiter)
    return list_demo_summaries()


@router.post(
    "/v1/demo-session",
    response_model=DemoSessionResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["demo"],
)
def create_demo_session(
    body: DemoSessionRequest,
    request: Request,
    settings: Settings = Depends(get_settings_dep),
    db: Database = Depends(get_db_dep),
    registry: PackRegistry = Depends(get_registry_dep),
    ip_limiter: SlidingWindowRateLimiter = Depends(get_ip_limiter_dep),
) -> DemoSessionResponse:
    """Create a real rule-engine session pre-loaded with a whitelisted fictional profile."""
    _enforce_ip_limit(request, settings, ip_limiter)
    db.purge_expired_sessions()

    profile = DEMO_PROFILES.get(body.profile_id)
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Unknown demo profile_id '{body.profile_id}'.",
        )
    target_pack_id = str(profile.get("pack_id") or body.pack_id)
    loaded_pack = registry.get_pack(target_pack_id)
    if loaded_pack is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Unknown pack_id '{target_pack_id}'.",
        )
    if body.language not in loaded_pack.pack.supported_languages:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Language '{body.language}' is not supported by pack '{target_pack_id}'.",
        )

    session_id = secrets.token_urlsafe(16)
    raw_token = generate_session_token()
    session = db.create_session(
        session_id=session_id,
        token_hash=hash_token(raw_token),
        pack_id=target_pack_id,
        language=body.language,
        ttl_hours=settings.session_ttl_hours,
    )
    answers: dict[str, Any] = dict(profile["answers"])
    for idx, (field, value) in enumerate(answers.items(), start=1):
        db.save_answer(session_id, field, value, idx)

    results = _evaluate_pack(loaded_pack, answers, body.language)
    return DemoSessionResponse(
        session_id=session_id,
        session_token=raw_token,
        pack_id=target_pack_id,
        language=body.language,
        profile_id=body.profile_id,
        profile_name=str(profile["name"]),
        expires_at=session["expires_at"],
        results=results,
    )


@router.post(
    "/v1/sessions",
    response_model=CreateSessionResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["sessions"],
)
def create_session(
    body: CreateSessionRequest,
    request: Request,
    settings: Settings = Depends(get_settings_dep),
    db: Database = Depends(get_db_dep),
    registry: PackRegistry = Depends(get_registry_dep),
    ip_limiter: SlidingWindowRateLimiter = Depends(get_ip_limiter_dep),
) -> CreateSessionResponse:
    _enforce_ip_limit(request, settings, ip_limiter)
    db.purge_expired_sessions()

    if not body.consent_accepted:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Consent must be accepted before starting a session.",
        )

    loaded_pack = registry.get_pack(body.pack_id)
    if loaded_pack is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Unknown pack_id '{body.pack_id}'.",
        )
    if body.language not in loaded_pack.pack.supported_languages:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Language '{body.language}' is not supported by pack '{body.pack_id}'.",
        )

    session_id = secrets.token_urlsafe(16)
    raw_token = generate_session_token()
    session = db.create_session(
        session_id=session_id,
        token_hash=hash_token(raw_token),
        pack_id=body.pack_id,
        language=body.language,
        ttl_hours=settings.session_ttl_hours,
    )

    first_q = get_next_question(loaded_pack.pack, {}, body.language)
    return CreateSessionResponse(
        session_id=session_id,
        session_token=raw_token,
        pack_id=body.pack_id,
        language=body.language,
        expires_at=session["expires_at"],
        consent_message_id=loaded_pack.pack.consent_message_id,
        first_question=first_q,
        results=(
            _evaluate_pack(loaded_pack, {}, body.language)
            if first_q is None
            else None
        ),
    )


@router.post("/v1/sessions/{session_id}/answer", response_model=AnswerResponse, tags=["sessions"])
async def submit_answer(
    session_id: str,
    request: Request,
    authorization: str | None = Header(default=None),
    settings: Settings = Depends(get_settings_dep),
    db: Database = Depends(get_db_dep),
    registry: PackRegistry = Depends(get_registry_dep),
    sarvam_client: SarvamClientProtocol = Depends(get_sarvam_dep),
    ip_limiter: SlidingWindowRateLimiter = Depends(get_ip_limiter_dep),
    session_limiter: SlidingWindowRateLimiter = Depends(get_session_limiter_dep),
) -> AnswerResponse:
    _enforce_ip_limit(request, settings, ip_limiter)
    session = _require_authenticated_session(session_id, authorization, db, settings, session_limiter)

    loaded_pack = registry.get_pack(session["pack_id"])
    if loaded_pack is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Pack associated with session is no longer loaded.",
        )

    language: Language = session["language"]
    answers = db.get_answers(session_id)
    current_q_view = get_next_question(loaded_pack.pack, answers, language)
    if current_q_view is None:
        return AnswerResponse(
            session_id=session_id,
            step=session["step"],
            complete=True,
            results=_evaluate_pack(loaded_pack, answers, language),
        )

    current_q = _find_question(loaded_pack, current_q_view.id)
    if current_q is None:
        raise HTTPException(status_code=500, detail="Current question definition missing.")

    content_type = (request.headers.get("content-type") or "").lower()

    # Branch 1: Multipart audio upload (never persisted or logged)
    if content_type.startswith("multipart/form-data"):
        form = await request.form()
        upload = form.get("file") or form.get("audio")
        if upload is None or not hasattr(upload, "read"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Audio file field 'file' is required for multipart voice answers.",
            )
        audio_bytes = await upload.read()
        audio_content_type = getattr(upload, "content_type", None)
        validate_upload(
            content_type=audio_content_type,
            payload=audio_bytes,
            allowed_types=ALLOWED_AUDIO_CONTENT_TYPES,
            max_bytes=settings.max_audio_upload_bytes,
            label="audio",
        )

        # Conservative pre-call check for up to max_audio_seconds (30s)
        projected_cost = (
            0.0
            if settings.sarvam_mode == "mock"
            else estimate_stt_cost_inr(settings.max_audio_seconds)
        )
        enforce_spend_cap(db.get_daily_spend_inr(), settings.daily_spend_cap_inr, projected_cost)

        try:
            transcription = sarvam_client.transcribe(audio_bytes, audio_content_type or "audio/wav", language)
            extraction = sarvam_client.extract_field(transcription.transcript, current_q, language)
        except SarvamServiceError as exc:
            detail = (
                "Voice credits are exhausted. Please continue using text or tap choices."
                if exc.quota_exhausted
                else str(exc)
            )
            raise HTTPException(status_code=exc.status_code, detail=detail) from exc

        total_cost = transcription.estimated_cost_inr + extraction.estimated_cost_inr
        if total_cost > 0:
            db.log_usage(service="voice_turn_stt_llm", units=1.0, estimated_cost_inr=total_cost)

        pending = PendingConfirmation(
            field=current_q.field,
            question_id=current_q.id,
            proposed_value=extraction.value,
            transcript=transcription.transcript,
            source="voice",
            prompt=current_q.prompt.get(language),
        )
        db.set_pending_confirmation(session_id, pending.model_dump())

        return AnswerResponse(
            session_id=session_id,
            step=session["step"],
            transcript=transcription.transcript,
            needs_confirmation=True,
            pending_confirmation=pending,
            next_question=current_q_view,
            complete=False,
        )

    # Branch 2: JSON tap/text answer or transcript confirmation/correction
    try:
        raw_json = await request.json()
        body = AnswerRequest.model_validate(raw_json)
    except (ValueError, ValidationError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid answer payload: {exc}",
        ) from exc

    pending_raw = session.get("pending_confirmation")
    candidate_value = body.value
    if body.confirm_pending:
        if pending_raw is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No pending value awaiting confirmation.",
            )
        if candidate_value is None:
            candidate_value = pending_raw.get("proposed_value")
        is_confirmed = True
    else:
        is_confirmed = body.confirmed

    try:
        coerced_value = coerce_answer_value(current_q, candidate_value)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    if current_q.requires_confirmation and not is_confirmed:
        pending = PendingConfirmation(
            field=current_q.field,
            question_id=current_q.id,
            proposed_value=coerced_value,
            transcript=str(coerced_value),
            source=body.source,
            prompt=current_q.prompt.get(language),
        )
        db.set_pending_confirmation(session_id, pending.model_dump())
        return AnswerResponse(
            session_id=session_id,
            step=session["step"],
            transcript=str(coerced_value),
            needs_confirmation=True,
            pending_confirmation=pending,
            next_question=question_to_view(current_q, language),
            complete=False,
        )

    next_step = session["step"] + 1
    db.save_answer(session_id, current_q.field, coerced_value, next_step)
    updated_answers = db.get_answers(session_id)
    next_q = get_next_question(loaded_pack.pack, updated_answers, language)

    if next_q is None:
        return AnswerResponse(
            session_id=session_id,
            step=next_step,
            needs_confirmation=False,
            next_question=None,
            complete=True,
            results=_evaluate_pack(loaded_pack, updated_answers, language),
        )

    return AnswerResponse(
        session_id=session_id,
        step=next_step,
        needs_confirmation=False,
        next_question=next_q,
        complete=False,
    )


@router.post("/v1/speak", response_model=SpeakResponse, tags=["voice"])
def speak(
    body: SpeakRequest,
    request: Request,
    settings: Settings = Depends(get_settings_dep),
    db: Database = Depends(get_db_dep),
    registry: PackRegistry = Depends(get_registry_dep),
    sarvam_client: SarvamClientProtocol = Depends(get_sarvam_dep),
    ip_limiter: SlidingWindowRateLimiter = Depends(get_ip_limiter_dep),
) -> SpeakResponse:
    """Synthesize speech ONLY for approved message IDs — never arbitrary client text."""
    _enforce_ip_limit(request, settings, ip_limiter)

    resolved = resolve_approved_message(body.message_id, body.language, registry.get_message)
    if resolved is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Unknown or unapproved message_id '{body.message_id}'.",
        )
    msg_id, text = resolved
    voice = sarvam_client.resolve_voice(body.language)
    cache_key = compute_audio_cache_key(text, body.language, voice)

    cached = db.get_audio_cache(cache_key)
    if cached is not None:
        cache_path = Path(cached["file_path"])
        if cache_path.exists():
            encoded = base64.b64encode(cache_path.read_bytes()).decode("ascii")
            return SpeakResponse(
                message_id=msg_id,
                language=body.language,
                voice=cached["voice"],
                text=text,
                cache_hit=True,
                mocked=False,
                audio_base64=encoded,
                content_type="audio/wav",
            )

    projected_cost = 0.0 if settings.sarvam_mode == "mock" else estimate_tts_cost_inr(text)
    enforce_spend_cap(db.get_daily_spend_inr(), settings.daily_spend_cap_inr, projected_cost)

    try:
        synthesis = sarvam_client.synthesize(text, body.language)
    except SarvamServiceError as exc:
        detail = (
            "Voice credits are exhausted. Please read the on-screen message."
            if exc.quota_exhausted
            else str(exc)
        )
        raise HTTPException(status_code=exc.status_code, detail=detail) from exc

    if synthesis.estimated_cost_inr > 0:
        db.log_usage(
            service="tts_bulbul_v4_flash",
            units=float(len(text)),
            estimated_cost_inr=synthesis.estimated_cost_inr,
        )

    audio_b64: str | None = None
    if synthesis.audio_bytes is not None:
        cache_dir = settings.resolved_path(settings.audio_cache_dir)
        cache_dir.mkdir(parents=True, exist_ok=True)
        cache_file = cache_dir / f"{cache_key}.wav"
        cache_file.write_bytes(synthesis.audio_bytes)
        db.put_audio_cache(
            cache_key=cache_key,
            message_id=msg_id,
            language=body.language,
            voice=synthesis.voice,
            file_path=str(cache_file),
        )
        audio_b64 = base64.b64encode(synthesis.audio_bytes).decode("ascii")

    return SpeakResponse(
        message_id=msg_id,
        language=body.language,
        voice=synthesis.voice,
        text=text,
        cache_hit=False,
        mocked=synthesis.mocked,
        audio_base64=audio_b64,
        content_type=synthesis.content_type,
    )


@router.post(
    "/v1/sessions/{session_id}/document",
    response_model=DocumentCheckResponse,
    tags=["documents"],
)
async def check_document(
    session_id: str,
    request: Request,
    authorization: str | None = Header(default=None),
    settings: Settings = Depends(get_settings_dep),
    db: Database = Depends(get_db_dep),
    ip_limiter: SlidingWindowRateLimiter = Depends(get_ip_limiter_dep),
    session_limiter: SlidingWindowRateLimiter = Depends(get_session_limiter_dep),
) -> JSONResponse:
    """P2 document photo check endpoint (enforces auth + upload guards, never saves image)."""
    _enforce_ip_limit(request, settings, ip_limiter)
    _require_authenticated_session(session_id, authorization, db, settings, session_limiter)

    form = await request.form()
    upload = form.get("file") or form.get("image")
    if upload is None or not hasattr(upload, "read"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image field 'file' is required.",
        )
    image_bytes = await upload.read()
    validate_upload(
        content_type=getattr(upload, "content_type", None),
        payload=image_bytes,
        allowed_types=ALLOWED_IMAGE_CONTENT_TYPES,
        max_bytes=settings.max_image_upload_bytes,
        label="image",
    )

    if not settings.enable_p2_document_check:
        return JSONResponse(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            content={
                "detail": "Document photo check (P2) is not enabled in this build. Please use the manual document checklist.",
            },
        )

    return JSONResponse(
        status_code=status.HTTP_200_OK,
        content=DocumentCheckResponse(
            session_id=session_id,
            found_items=[],
            missing_items=[],
            mocked=True,
        ).model_dump(),
    )


def _build_assistant_context(
    loaded_pack: LoadedPack,
    answers: dict[str, Any],
    language: Language,
    all_packs: list[LoadedPack] | None = None,
) -> tuple[str, list[str]]:
    """Build a compact, strictly verified context block for the Q&A assistant."""
    if all_packs is not None:
        lines: list[str] = ["Available ClearDesk guides and schemes:"]
        sources: list[str] = []
        for lp in all_packs:
            lines.append(f"[{lp.pack.title.get(language)}]")
            for scheme in lp.schemes:
                if scheme.source_url and scheme.source_url not in sources:
                    sources.append(scheme.source_url)
                lines.append(
                    f"- {scheme.name.get(language)} ({scheme.state}) | portal={scheme.application_url}"
                )
        return "\n".join(lines), sources[:8]

    lines = [f"Pack: {loaded_pack.pack.title.get(language)}"]
    current_q = get_next_question(loaded_pack.pack, answers, language)
    if current_q is not None:
        lines.append(f"Current question: {current_q.prompt}")
        if current_q.help_text:
            lines.append(f"Help: {current_q.help_text}")

    evaluations = _evaluate_pack(loaded_pack, answers, language)
    sources: list[str] = []
    for ev, scheme in zip(evaluations, loaded_pack.schemes, strict=True):
        if ev.source_url and ev.source_url not in sources:
            sources.append(ev.source_url)
        doc_names = ", ".join(d.label.get(language) for d in scheme.required_documents[:6])
        failed_or_missing = [
            item.label for item in ev.evidence if item.outcome in {"failed", "missing"}
        ]
        detail = f"; pending/failed={', '.join(failed_or_missing[:3])}" if failed_or_missing else ""
        lines.append(
            f"- {ev.scheme_name} | status={ev.status} | portal={ev.application_url} | docs={doc_names}{detail}"
        )
    return "\n".join(lines), sources


@router.post("/v1/sessions/{session_id}/back", response_model=BackResponse, tags=["sessions"])
def go_back(
    session_id: str,
    request: Request,
    authorization: str | None = Header(default=None),
    settings: Settings = Depends(get_settings_dep),
    db: Database = Depends(get_db_dep),
    registry: PackRegistry = Depends(get_registry_dep),
    ip_limiter: SlidingWindowRateLimiter = Depends(get_ip_limiter_dep),
    session_limiter: SlidingWindowRateLimiter = Depends(get_session_limiter_dep),
) -> BackResponse:
    """Undo the last confirmed answer so users can fix a mis-tap without restarting."""
    _enforce_ip_limit(request, settings, ip_limiter)
    session = _require_authenticated_session(session_id, authorization, db, settings, session_limiter)
    loaded_pack = registry.get_pack(session["pack_id"])
    if loaded_pack is None:
        raise HTTPException(status_code=500, detail="Pack associated with session is missing.")

    new_step = max(int(session["step"]) - 1, 0)
    removed = db.delete_last_answer(session_id, new_step)
    answers = db.get_answers(session_id)
    language: Language = session["language"]
    question = get_next_question(loaded_pack.pack, answers, language)
    return BackResponse(
        session_id=session_id,
        step=new_step if removed is not None else int(session["step"]),
        removed_field=removed,
        question=question,
    )


async def _handle_assistant_query(
    *,
    request: Request,
    session_id: str | None,
    loaded_pack: LoadedPack,
    answers: dict[str, Any] | None,
    language: Language,
    settings: Settings,
    db: Database,
    sarvam_client: SarvamClientProtocol,
    default_question_text: str | None = None,
    all_packs: list[LoadedPack] | None = None,
) -> AskResponse:
    """Shared guarded handler for both public and session-scoped assistant requests."""
    content_type = (request.headers.get("content-type") or "").lower()
    total_cost = 0.0

    if content_type.startswith("multipart/form-data"):
        form = await request.form()
        upload = form.get("file") or form.get("audio")
        if upload is None or not hasattr(upload, "read"):
            raise HTTPException(status_code=400, detail="Audio file field 'file' is required.")
        raw_lang = form.get("language")
        if session_id is None and isinstance(raw_lang, str) and raw_lang in {"bn", "hi", "en"}:
            language = raw_lang  # type: ignore[assignment]
        audio_bytes = await upload.read()
        audio_content_type = getattr(upload, "content_type", None)
        validate_upload(
            content_type=audio_content_type,
            payload=audio_bytes,
            allowed_types=ALLOWED_AUDIO_CONTENT_TYPES,
            max_bytes=settings.max_audio_upload_bytes,
            label="audio",
        )
        projected = (
            0.0 if settings.sarvam_mode == "mock" else estimate_stt_cost_inr(settings.max_audio_seconds)
        )
        enforce_spend_cap(db.get_daily_spend_inr(), settings.daily_spend_cap_inr, projected)
        try:
            transcription = sarvam_client.transcribe(audio_bytes, audio_content_type or "audio/wav", language)
        except SarvamServiceError as exc:
            raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
        question_text = transcription.transcript.strip()
        total_cost += transcription.estimated_cost_inr
        if not question_text:
            raise HTTPException(
                status_code=422,
                detail="Could not hear a clear question. Please try speaking again or type it.",
            )
    else:
        question_text = (default_question_text or "").strip()

    # Deterministic input guardrail — blocks system probes & abuse before calling LLM (0 tokens!)
    refusal = check_user_question(question_text, language)
    if refusal is not None:
        if total_cost > 0:
            db.log_usage(service="assistant_qa_stt_only", units=1.0, estimated_cost_inr=total_cost)
        return AskResponse(
            session_id=session_id,
            language=language,
            question_text=question_text,
            reply=refusal,
            sources=[],
            mocked=False,
        )

    context_summary, sources = _build_assistant_context(
        loaded_pack, answers or {}, language, all_packs=all_packs
    )
    try:
        reply_obj = sarvam_client.answer_question(question_text, context_summary, language)
    except SarvamServiceError as exc:
        detail = (
            "Voice credits are exhausted. Please read the on-screen evidence cards."
            if exc.quota_exhausted
            else "The helper is temporarily unavailable. Please try again shortly or check the on-screen cards."
        )
        raise HTTPException(status_code=exc.status_code, detail=detail) from exc

    total_cost += reply_obj.estimated_cost_inr
    if total_cost > 0:
        db.log_usage(service="assistant_qa", units=1.0, estimated_cost_inr=total_cost)

    safe_reply = sanitize_assistant_reply(reply_obj.reply, language)
    return AskResponse(
        session_id=session_id,
        language=language,
        question_text=question_text,
        reply=safe_reply,
        sources=sources,
        mocked=reply_obj.mocked,
    )


@router.post("/v1/ask", response_model=AskResponse, tags=["assistant"])
async def ask_public_assistant(
    request: Request,
    settings: Settings = Depends(get_settings_dep),
    db: Database = Depends(get_db_dep),
    registry: PackRegistry = Depends(get_registry_dep),
    sarvam_client: SarvamClientProtocol = Depends(get_sarvam_dep),
    ip_limiter: SlidingWindowRateLimiter = Depends(get_ip_limiter_dep),
) -> AskResponse:
    """Public grounded Q&A assistant (works from any screen before starting a session)."""
    _enforce_ip_limit(request, settings, ip_limiter)
    content_type = (request.headers.get("content-type") or "").lower()

    language: Language = "en"
    pack_id = "wb_students"
    question_text: str | None = None
    if not content_type.startswith("multipart/form-data"):
        try:
            body = PublicAskRequest.model_validate(await request.json())
        except (ValueError, ValidationError) as exc:
            raise HTTPException(status_code=400, detail="Please enter a valid question.") from exc
        language = body.language
        pack_id = body.pack_id
        question_text = body.question

    loaded_pack = registry.get_pack(pack_id)
    if loaded_pack is None:
        raise HTTPException(status_code=404, detail="Selected guide could not be found.")

    return await _handle_assistant_query(
        request=request,
        session_id=None,
        loaded_pack=loaded_pack,
        answers=None,
        language=language,
        settings=settings,
        db=db,
        sarvam_client=sarvam_client,
        default_question_text=question_text,
        all_packs=registry.list_packs(),
    )


@router.post("/v1/sessions/{session_id}/ask", response_model=AskResponse, tags=["sessions"])
async def ask_assistant(
    session_id: str,
    request: Request,
    authorization: str | None = Header(default=None),
    settings: Settings = Depends(get_settings_dep),
    db: Database = Depends(get_db_dep),
    registry: PackRegistry = Depends(get_registry_dep),
    sarvam_client: SarvamClientProtocol = Depends(get_sarvam_dep),
    ip_limiter: SlidingWindowRateLimiter = Depends(get_ip_limiter_dep),
    session_limiter: SlidingWindowRateLimiter = Depends(get_session_limiter_dep),
) -> AskResponse:
    """Grounded text or voice Q&A assistant — explains verified facts, never decides eligibility."""
    _enforce_ip_limit(request, settings, ip_limiter)
    session = _require_authenticated_session(session_id, authorization, db, settings, session_limiter)
    loaded_pack = registry.get_pack(session["pack_id"])
    if loaded_pack is None:
        raise HTTPException(status_code=500, detail="Pack associated with session is missing.")

    language: Language = session["language"]
    content_type = (request.headers.get("content-type") or "").lower()
    question_text: str | None = None
    if not content_type.startswith("multipart/form-data"):
        try:
            body = AskRequest.model_validate(await request.json())
        except (ValueError, ValidationError) as exc:
            raise HTTPException(status_code=400, detail="Please enter a valid question.") from exc
        question_text = body.question

    answers = db.get_answers(session_id)
    return await _handle_assistant_query(
        request=request,
        session_id=session_id,
        loaded_pack=loaded_pack,
        answers=answers,
        language=language,
        settings=settings,
        db=db,
        sarvam_client=sarvam_client,
        default_question_text=question_text,
    )


@router.delete(
    "/v1/sessions/{session_id}",
    response_model=DeleteSessionResponse,
    tags=["sessions"],
)
def delete_session(
    session_id: str,
    request: Request,
    authorization: str | None = Header(default=None),
    settings: Settings = Depends(get_settings_dep),
    db: Database = Depends(get_db_dep),
    ip_limiter: SlidingWindowRateLimiter = Depends(get_ip_limiter_dep),
    session_limiter: SlidingWindowRateLimiter = Depends(get_session_limiter_dep),
) -> DeleteSessionResponse:
    _enforce_ip_limit(request, settings, ip_limiter)
    _require_authenticated_session(session_id, authorization, db, settings, session_limiter)
    deleted = db.delete_session(session_id)
    return DeleteSessionResponse(
        session_id=session_id,
        deleted=deleted,
        message="Session and associated answers have been permanently deleted.",
    )
