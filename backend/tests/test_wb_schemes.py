"""Test profiles for Aikyashree SVMCM, Kanyashree K2, Oasis, and WBSCC."""

from __future__ import annotations

from datetime import date

import pytest

from app.rule_engine import evaluate_scheme

AS_OF = date(2026, 12, 25)


def _scheme(registry, scheme_id: str):
    pack = registry.get_pack("wb_students")
    assert pack is not None
    return next(s for s in pack.schemes if s.scheme_id == scheme_id)


def _base_profile(**overrides):
    data = {
        "is_wb_domicile": True,
        "wb_residency_10_years": True,
        "studying_in_wb_regular_course": True,
        "is_minority_community": False,
        "social_category": "general",
        "gender": "female",
        "age_years": 18,
        "is_unmarried": True,
        "receives_other_govt_scholarship": False,
        "course_level": "ug",
        "last_exam_percentage": 68.0,
        "annual_family_income_inr": 150000,
        "has_year_gap": False,
    }
    data.update(overrides)
    return data


# --- Aikyashree SVMCM (Minorities) ---


def test_aikyashree_all_met_and_ug_eng_threshold(registry):
    s = _scheme(registry, "wb_aikyashree_svmcm")
    ok = evaluate_scheme(s, _base_profile(is_minority_community=True), "en", as_of=AS_OF)
    assert ok.status == "likely_eligible"
    assert ok.source_url == "https://wbmdfcscholarship.in/"

    eng_exact = evaluate_scheme(
        s,
        _base_profile(is_minority_community=True, course_level="ug_engineering", last_exam_percentage=55.0),
        "bn",
        as_of=AS_OF,
    )
    assert eng_exact.status == "likely_eligible"


@pytest.mark.parametrize(
    "overrides",
    [
        {"is_minority_community": False},
        {"is_minority_community": True, "annual_family_income_inr": 250001},
        {"is_minority_community": True, "course_level": "ug_engineering", "last_exam_percentage": 54.9},
        {"is_minority_community": True, "receives_other_govt_scholarship": True},
    ],
)
def test_aikyashree_failures(registry, overrides):
    s = _scheme(registry, "wb_aikyashree_svmcm")
    assert evaluate_scheme(s, _base_profile(**overrides), "en", as_of=AS_OF).status == "does_not_match"


def test_aikyashree_expired_and_missing(registry):
    s = _scheme(registry, "wb_aikyashree_svmcm")
    p = _base_profile(is_minority_community=True)
    del p["last_exam_percentage"]
    assert evaluate_scheme(s, p, "hi", as_of=AS_OF).status == "needs_information"
    assert evaluate_scheme(s.model_copy(update={"status": "expired"}), _base_profile(), "en", as_of=AS_OF).status == "not_verified"


# --- Kanyashree K2 ---


def test_kanyashree_k2_all_met_and_boundary_age(registry):
    s = _scheme(registry, "wb_kanyashree_k2")
    ok = evaluate_scheme(s, _base_profile(gender="female", is_unmarried=True, age_years=18), "bn", as_of=AS_OF)
    assert ok.status == "likely_eligible"
    assert ok.source_url == "https://www.wbkanyashree.gov.in/"


@pytest.mark.parametrize(
    "overrides",
    [
        {"gender": "male"},
        {"gender": "female", "is_unmarried": False},
        {"gender": "female", "is_unmarried": True, "age_years": 17},
        {"gender": "female", "is_unmarried": True, "age_years": 19},
        {"is_wb_domicile": False},
    ],
)
def test_kanyashree_k2_failures(registry, overrides):
    s = _scheme(registry, "wb_kanyashree_k2")
    assert evaluate_scheme(s, _base_profile(**overrides), "en", as_of=AS_OF).status == "does_not_match"


def test_kanyashree_k2_missing_and_unverified(registry):
    s = _scheme(registry, "wb_kanyashree_k2")
    p = _base_profile()
    del p["is_unmarried"]
    assert evaluate_scheme(s, p, "en", as_of=AS_OF).status == "needs_information"
    assert evaluate_scheme(s.model_copy(update={"verified_at": None}), _base_profile(), "en", as_of=AS_OF).status == "not_verified"


# --- Oasis Post-Matric (SC/ST/OBC) ---


@pytest.mark.parametrize(
    "category,income,expected",
    [
        ("sc", 250000, "likely_eligible"),
        ("sc", 250001, "does_not_match"),
        ("st", 250000, "likely_eligible"),
        ("obc", 100000, "likely_eligible"),
        ("obc", 100001, "does_not_match"),
        ("general", 50000, "does_not_match"),
    ],
)
def test_oasis_category_and_income_thresholds(registry, category, income, expected):
    s = _scheme(registry, "wb_oasis")
    res = evaluate_scheme(
        s,
        _base_profile(social_category=category, annual_family_income_inr=income),
        "hi",
        as_of=AS_OF,
    )
    assert res.status == expected
    assert res.source_url == "https://oasis.gov.in/"


def test_oasis_missing_and_expired(registry):
    s = _scheme(registry, "wb_oasis")
    p = _base_profile()
    del p["social_category"]
    assert evaluate_scheme(s, p, "en", as_of=AS_OF).status == "needs_information"
    assert evaluate_scheme(s, _base_profile(social_category="sc"), "en", as_of=date(2027, 8, 1)).status == "not_verified"


# --- West Bengal Student Credit Card ---


@pytest.mark.parametrize(
    "residency,age,expected",
    [
        (True, 40, "likely_eligible"),
        (True, 41, "does_not_match"),
        (False, 22, "does_not_match"),
    ],
)
def test_wbscc_residency_and_age_thresholds(registry, residency, age, expected):
    s = _scheme(registry, "wb_student_credit_card")
    res = evaluate_scheme(
        s,
        _base_profile(wb_residency_10_years=residency, age_years=age),
        "en",
        as_of=AS_OF,
    )
    assert res.status == expected
    assert res.source_url == "https://wbscc.wb.gov.in/"


def test_wbscc_missing_and_under_review(registry):
    s = _scheme(registry, "wb_student_credit_card")
    p = _base_profile()
    del p["wb_residency_10_years"]
    assert evaluate_scheme(s, p, "bn", as_of=AS_OF).status == "needs_information"
    assert evaluate_scheme(s.model_copy(update={"status": "under_review"}), _base_profile(), "en", as_of=AS_OF).status == "not_verified"
