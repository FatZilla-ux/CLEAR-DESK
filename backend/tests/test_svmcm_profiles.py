"""Comprehensive SVMCM test profiles per PRD success measures.

Covers:
1. All conditions met (across course levels + year-gap conditional document)
2. One condition failed (domicile, course mode, minority routing, dual scholarship, marks, income)
3. Missing information
4. Exact thresholds (60%, 53%, 55%, 45%, ₹2,50,000)
5. Outdated / expired / under_review / missing verification metadata
6. Multilingual output (bn, hi, en) + mandatory source metadata on every result
"""

from __future__ import annotations

from datetime import date

import pytest

from app.rule_engine import evaluate_scheme

AS_OF = date(2026, 12, 25)


def base_ug_profile(**overrides):
    profile = {
        "is_wb_domicile": True,
        "studying_in_wb_regular_course": True,
        "is_minority_community": False,
        "receives_other_govt_scholarship": False,
        "course_level": "ug",
        "last_exam_percentage": 72.5,
        "annual_family_income_inr": 180000,
        "has_year_gap": False,
    }
    profile.update(overrides)
    return profile


def test_all_conditions_met_ug(svmcm_scheme):
    res = evaluate_scheme(svmcm_scheme, base_ug_profile(), "en", as_of=AS_OF)
    assert res.status == "likely_eligible"
    assert res.source_url == "https://svmcm.wbhed.gov.in/"
    assert res.application_url == "https://svmcm.wb.gov.in/"
    assert res.verified_at is not None
    assert res.next_step_card is not None
    doc_ids = {d["id"] for d in res.next_step_card.documents}
    assert "doc_income_certificate" in doc_ids
    assert "doc_kanyashree_id" not in doc_ids
    assert "doc_year_gap_certificate" not in doc_ids
    assert all(item.outcome == "passed" for item in res.evidence)


def test_year_gap_adds_gap_certificate_document(svmcm_scheme):
    res = evaluate_scheme(svmcm_scheme, base_ug_profile(has_year_gap=True), "en", as_of=AS_OF)
    assert res.status == "likely_eligible"
    assert res.next_step_card is not None
    doc_ids = {d["id"] for d in res.next_step_card.documents}
    assert "doc_year_gap_certificate" in doc_ids


def test_kanyashree_k3_pg_waives_income_and_lowers_marks(svmcm_scheme):
    profile = base_ug_profile(
        course_level="pg_kanyashree_k3",
        last_exam_percentage=45.0,
    )
    del profile["annual_family_income_inr"]
    res = evaluate_scheme(svmcm_scheme, profile, "bn", as_of=AS_OF)
    assert res.status == "likely_eligible"
    assert res.next_step_card is not None
    doc_ids = {d["id"] for d in res.next_step_card.documents}
    assert "doc_kanyashree_id" in doc_ids
    assert "doc_income_certificate" not in doc_ids


@pytest.mark.parametrize(
    "overrides,expected_failed_rule",
    [
        ({"is_wb_domicile": False}, "rule_wb_domicile"),
        ({"studying_in_wb_regular_course": False}, "rule_wb_regular_course"),
        ({"is_minority_community": True}, "rule_non_minority_portal_routing"),
        ({"receives_other_govt_scholarship": True}, "rule_no_dual_scholarship"),
        ({"last_exam_percentage": 59.99}, "rule_marks_hs_ug_diploma"),
        ({"annual_family_income_inr": 250001}, "rule_income_hs_ug_diploma"),
        ({"course_level": "pg_general", "last_exam_percentage": 52.99}, "rule_marks_pg_general"),
        ({"course_level": "pg_technical", "last_exam_percentage": 54.99}, "rule_marks_pg_technical"),
        ({"course_level": "pg_kanyashree_k3", "last_exam_percentage": 44.99}, "rule_marks_kanyashree_k3"),
        ({"course_level": "phd", "last_exam_percentage": 54.5}, "rule_marks_phd"),
    ],
)
def test_one_condition_failed(svmcm_scheme, overrides, expected_failed_rule):
    res = evaluate_scheme(svmcm_scheme, base_ug_profile(**overrides), "en", as_of=AS_OF)
    assert res.status == "does_not_match"
    assert res.next_step_card is None
    assert res.source_url is not None
    failed_ids = {item.rule_id for item in res.evidence if item.outcome == "failed"}
    assert expected_failed_rule in failed_ids


@pytest.mark.parametrize(
    "course_level,exact_marks,exact_income",
    [
        ("hs", 60.0, 250000),
        ("ug", 60.0, 250000),
        ("diploma", 60.0, 250000),
        ("pg_general", 53.0, 250000),
        ("pg_technical", 55.0, 250000),
        ("phd", 55.0, 250000),
    ],
)
def test_exact_thresholds_pass(svmcm_scheme, course_level, exact_marks, exact_income):
    res = evaluate_scheme(
        svmcm_scheme,
        base_ug_profile(
            course_level=course_level,
            last_exam_percentage=exact_marks,
            annual_family_income_inr=exact_income,
        ),
        "en",
        as_of=AS_OF,
    )
    assert res.status == "likely_eligible"


def test_missing_information_returns_needs_information(svmcm_scheme):
    profile = base_ug_profile()
    del profile["annual_family_income_inr"]
    res = evaluate_scheme(svmcm_scheme, profile, "hi", as_of=AS_OF)
    assert res.status == "needs_information"
    assert res.next_step_card is None
    missing_ids = {item.rule_id for item in res.evidence if item.outcome == "missing"}
    assert "rule_income_hs_ug_diploma" in missing_ids


def test_missing_course_level_returns_needs_information(svmcm_scheme):
    profile = base_ug_profile()
    del profile["course_level"]
    res = evaluate_scheme(svmcm_scheme, profile, "en", as_of=AS_OF)
    assert res.status == "needs_information"
    assert res.source_url is not None


def test_expired_status_returns_not_verified(svmcm_scheme):
    expired = svmcm_scheme.model_copy(update={"status": "expired"})
    res = evaluate_scheme(expired, base_ug_profile(), "en", as_of=AS_OF)
    assert res.status == "not_verified"
    assert res.source_url is not None
    assert res.evidence[0].outcome == "not_verified"


def test_under_review_status_returns_not_verified(svmcm_scheme):
    under_review = svmcm_scheme.model_copy(update={"status": "under_review"})
    res = evaluate_scheme(under_review, base_ug_profile(), "bn", as_of=AS_OF)
    assert res.status == "not_verified"
    assert res.source_url is not None


def test_effective_until_passed_returns_not_verified(svmcm_scheme):
    res = evaluate_scheme(svmcm_scheme, base_ug_profile(), "en", as_of=date(2027, 7, 1))
    assert res.status == "not_verified"
    assert res.source_url is not None


def test_effective_from_in_future_returns_not_verified(svmcm_scheme):
    res = evaluate_scheme(svmcm_scheme, base_ug_profile(), "en", as_of=date(2026, 6, 30))
    assert res.status == "not_verified"


def test_missing_verified_at_returns_not_verified(svmcm_scheme):
    unchecked = svmcm_scheme.model_copy(update={"verified_at": None})
    res = evaluate_scheme(unchecked, base_ug_profile(), "hi", as_of=AS_OF)
    assert res.status == "not_verified"
    assert res.source_url is not None


@pytest.mark.parametrize("lang", ["en", "hi", "bn"])
def test_multilingual_results_always_have_source(svmcm_scheme, lang):
    res = evaluate_scheme(svmcm_scheme, base_ug_profile(), lang, as_of=AS_OF)
    assert res.status == "likely_eligible"
    assert res.scheme_name
    assert res.reason
    assert res.source_url and res.source_url.startswith("https://")
    assert res.application_url and res.application_url.startswith("https://")
    assert res.verified_at is not None
    assert res.version == "2026-27.1"
    assert res.next_step_card is not None
    assert len(res.next_step_card.steps) >= 3
