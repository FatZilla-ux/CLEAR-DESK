"""End-to-end API tests using FastAPI TestClient."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


def _start_session(client: TestClient, language: str = "en") -> tuple[str, dict[str, str], dict]:
    resp = client.post(
        "/v1/sessions",
        json={"pack_id": "wb_students", "language": language, "consent_accepted": True},
    )
    assert resp.status_code == 201
    data = resp.json()
    headers = {"Authorization": f"Bearer {data['session_token']}"}
    return data["session_id"], headers, data


def test_health_does_not_leak_api_key(client: TestClient):
    resp = client.get("/health")
    assert resp.status_code == 200
    assert "super-secret-never-leak" not in resp.text
    assert resp.json()["sarvam_mode"] == "mock"
    assert resp.json()["packs_loaded"] >= 1


def test_list_packs_localized(client: TestClient):
    resp = client.get("/v1/packs?language=bn")
    assert resp.status_code == 200
    packs = resp.json()
    ids = {p["pack_id"] for p in packs}
    assert ids == {"wb_students", "india_bank", "india_post", "wb_hospital"}
    wb = next(p for p in packs if p["pack_id"] == "wb_students")
    assert "পশ্চিমবঙ্গ" in wb["title"]


def test_create_session_requires_consent(client: TestClient):
    resp = client.post(
        "/v1/sessions",
        json={"pack_id": "wb_students", "language": "en", "consent_accepted": False},
    )
    assert resp.status_code == 400


def test_full_interview_flow_with_confirmation_gate(client: TestClient):
    session_id, headers, created = _start_session(client, "en")
    assert created["first_question"]["field"] == "is_wb_domicile"

    answers = [
        ({"value": True}, "wb_residency_10_years"),
        ({"value": True}, "studying_in_wb_regular_course"),
        ({"value": True}, "is_minority_community"),
        ({"value": False}, "social_category"),
        ({"value": "general"}, "gender"),
        ({"value": "female"}, "age_years"),
    ]
    for payload, expected_next in answers:
        r = client.post(f"/v1/sessions/{session_id}/answer", headers=headers, json=payload)
        assert r.status_code == 200
        assert r.json()["next_question"]["field"] == expected_next

    # Age requires confirmation first
    r = client.post(
        f"/v1/sessions/{session_id}/answer",
        headers=headers,
        json={"value": 18, "confirmed": False, "source": "text"},
    )
    assert r.json()["needs_confirmation"] is True
    assert r.json()["next_question"]["field"] == "age_years"

    r = client.post(f"/v1/sessions/{session_id}/answer", headers=headers, json={"confirm_pending": True})
    assert r.json()["next_question"]["field"] == "is_unmarried"

    for payload, expected_next in [
        ({"value": True}, "receives_other_govt_scholarship"),
        ({"value": False}, "course_level"),
        ({"value": "ug"}, "last_exam_percentage"),
    ]:
        r = client.post(f"/v1/sessions/{session_id}/answer", headers=headers, json=payload)
        assert r.json()["next_question"]["field"] == expected_next

    # Marks require confirmation first
    r = client.post(
        f"/v1/sessions/{session_id}/answer",
        headers=headers,
        json={"value": 60, "confirmed": False, "source": "text"},
    )
    assert r.json()["needs_confirmation"] is True

    r = client.post(f"/v1/sessions/{session_id}/answer", headers=headers, json={"confirm_pending": True})
    assert r.json()["next_question"]["field"] == "annual_family_income_inr"

    # Income submitted unconfirmed, then edited while confirming
    r = client.post(
        f"/v1/sessions/{session_id}/answer",
        headers=headers,
        json={"value": 300000, "confirmed": False, "source": "text"},
    )
    assert r.json()["needs_confirmation"] is True

    r = client.post(
        f"/v1/sessions/{session_id}/answer",
        headers=headers,
        json={"confirm_pending": True, "value": 250000},
    )
    assert r.json()["next_question"]["field"] == "has_year_gap"

    # Year gap -> completes interview and returns deterministic results for all 5 schemes
    r = client.post(f"/v1/sessions/{session_id}/answer", headers=headers, json={"value": True})
    body = r.json()
    assert body["complete"] is True
    assert len(body["results"]) == 5
    by_id = {ev["scheme_id"]: ev for ev in body["results"]}
    assert by_id["wb_svmcm"]["status"] == "likely_eligible"
    assert by_id["wb_aikyashree_svmcm"]["status"] == "does_not_match"
    assert by_id["wb_kanyashree_k2"]["status"] == "likely_eligible"
    assert by_id["wb_oasis"]["status"] == "does_not_match"
    assert by_id["wb_student_credit_card"]["status"] == "likely_eligible"
    assert any(d["id"] == "doc_year_gap_certificate" for d in by_id["wb_svmcm"]["next_step_card"]["documents"])


def test_kanyashree_k3_skips_income_question(client: TestClient):
    session_id, headers, _ = _start_session(client, "en")
    for payload in [
        {"value": True},
        {"value": True},
        {"value": True},
        {"value": False},
        {"value": "general"},
        {"value": "female"},
        {"value": 22, "confirmed": True},
        {"value": True},
        {"value": False},
        {"value": "pg_kanyashree_k3"},
        {"value": 45, "confirmed": True},
    ]:
        r = client.post(f"/v1/sessions/{session_id}/answer", headers=headers, json=payload)
        assert r.status_code == 200
    assert r.json()["next_question"]["field"] == "has_year_gap"


def test_back_and_ask_assistant_endpoints(client: TestClient):
    session_id, headers, _ = _start_session(client, "en")
    client.post(f"/v1/sessions/{session_id}/answer", headers=headers, json={"value": True})

    # Rewind previous answer
    back = client.post(f"/v1/sessions/{session_id}/back", headers=headers)
    assert back.status_code == 200
    assert back.json()["removed_field"] == "is_wb_domicile"
    assert back.json()["question"]["field"] == "is_wb_domicile"

    # Grounded text assistant
    ask = client.post(
        f"/v1/sessions/{session_id}/ask",
        headers=headers,
        json={"question": "What documents do I need for SVMCM?"},
    )
    assert ask.status_code == 200
    assert ask.json()["mocked"] is True
    assert len(ask.json()["sources"]) == 5

    # Voice assistant (mocked)
    vask = client.post(
        f"/v1/sessions/{session_id}/ask",
        headers=headers,
        files={"file": ("q.wav", b"RIFFfakewavdata", "audio/wav")},
    )
    assert vask.status_code == 200
    assert vask.json()["question_text"]

    # Auth required
    assert client.post(f"/v1/sessions/{session_id}/ask", json={"question": "Hi"}).status_code == 401


def test_mock_voice_upload_requires_confirmation(client: TestClient):
    session_id, headers, _ = _start_session(client, "bn")
    r = client.post(
        f"/v1/sessions/{session_id}/answer",
        headers=headers,
        files={"file": ("sample.wav", b"RIFFfakewavdata", "audio/wav")},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["needs_confirmation"] is True
    assert body["transcript"] is not None
    assert body["next_question"]["field"] == "is_wb_domicile"

    # Bad MIME type rejected
    bad = client.post(
        f"/v1/sessions/{session_id}/answer",
        headers=headers,
        files={"file": ("malware.exe", b"MZ123", "application/octet-stream")},
    )
    assert bad.status_code == 415


def test_session_auth_and_delete(client: TestClient):
    session_id, headers, _ = _start_session(client, "en")

    # Missing token -> 401
    assert client.post(f"/v1/sessions/{session_id}/answer", json={"value": True}).status_code == 401
    # Wrong token -> 401
    assert (
        client.post(
            f"/v1/sessions/{session_id}/answer",
            headers={"Authorization": "Bearer wrong"},
            json={"value": True},
        ).status_code
        == 401
    )

    # Delete session
    deleted = client.delete(f"/v1/sessions/{session_id}", headers=headers)
    assert deleted.status_code == 200
    assert deleted.json()["deleted"] is True

    # Subsequent access -> 404
    assert (
        client.post(f"/v1/sessions/{session_id}/answer", headers=headers, json={"value": True}).status_code
        == 404
    )


def test_speak_allows_only_approved_message_ids(client: TestClient):
    ok = client.post("/v1/speak", json={"message_id": "wb_svmcm_likely_eligible", "language": "hi"})
    assert ok.status_code == 200
    assert ok.json()["mocked"] is True
    assert "स्वामी विवेकानंद" in ok.json()["text"]

    # Free text or unknown ID is rejected
    bad = client.post("/v1/speak", json={"message_id": "Read this arbitrary text", "language": "en"})
    assert bad.status_code == 404


def test_document_endpoint_guards_and_p2_stub(client: TestClient):
    session_id, headers, _ = _start_session(client, "en")
    bad_type = client.post(
        f"/v1/sessions/{session_id}/document",
        headers=headers,
        files={"file": ("note.txt", b"hello", "text/plain")},
    )
    assert bad_type.status_code == 415

    stub = client.post(
        f"/v1/sessions/{session_id}/document",
        headers=headers,
        files={"file": ("marksheet.png", b"\x89PNGfake", "image/png")},
    )
    assert stub.status_code == 501


def test_rate_limiting_enforced(test_settings: Settings):
    tight = test_settings.model_copy(update={"rate_limit_per_ip_per_min": 2})
    app = create_app(tight)
    with TestClient(app) as tc:
        assert tc.get("/v1/packs").status_code == 200
        assert tc.get("/v1/packs").status_code == 200
        assert tc.get("/v1/packs").status_code == 429


def test_demo_profiles_and_demo_session_run_real_rule_engine(client: TestClient):
    profiles = client.get("/v1/demo-profiles")
    assert profiles.status_code == 200
    ids = [p["profile_id"] for p in profiles.json()]
    assert set(ids) == {"imran_student", "sunita_bank", "mohan_post", "lakshmi_hospital"}

    demo = client.post(
        "/v1/demo-session",
        json={"pack_id": "wb_students", "language": "en", "profile_id": "imran_student"},
    )
    assert demo.status_code == 201
    data = demo.json()
    assert len(data["results"]) == 5
    by_id = {ev["scheme_id"]: ev for ev in data["results"]}
    assert by_id["wb_svmcm"]["status"] == "does_not_match"
    assert by_id["wb_aikyashree_svmcm"]["status"] == "likely_eligible"
    assert by_id["wb_student_credit_card"]["status"] == "likely_eligible"

    bank_demo = client.post(
        "/v1/demo-session",
        json={"pack_id": "india_bank", "language": "hi", "profile_id": "sunita_bank"},
    )
    assert bank_demo.status_code == 201
    assert len(bank_demo.json()["results"]) == 4

    # Real session token allows asking the grounded assistant immediately
    headers = {"Authorization": f"Bearer {data['session_token']}"}
    ask = client.post(
        f"/v1/sessions/{data['session_id']}/ask",
        headers=headers,
        json={"question": "Why Aikyashree?"},
    )
    assert ask.status_code == 200

    # Unknown profile -> 404
    missing = client.post(
        "/v1/demo-session",
        json={"pack_id": "wb_students", "language": "en", "profile_id": "unknown"},
    )
    assert missing.status_code == 404
