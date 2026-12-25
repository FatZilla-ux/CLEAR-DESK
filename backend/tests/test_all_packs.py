"""Tests covering Bank, Post Office, and Hospital packs (all 11 new schemes)."""

from __future__ import annotations

from datetime import date

import pytest

from app.messages import resolve_approved_message
from app.rule_engine import evaluate_scheme

AS_OF = date(2026, 12, 25)


def _scheme(registry, pack_id: str, scheme_id: str):
    pack = registry.get_pack(pack_id)
    assert pack is not None
    return next(s for s in pack.schemes if s.scheme_id == scheme_id)


def test_all_four_packs_and_message_ids_load_cleanly(registry):
    packs = registry.list_packs()
    assert len(packs) == 4
    total_schemes = sum(len(p.schemes) for p in packs)
    assert total_schemes == 16

    for lp in packs:
        ids = []
        if lp.pack.consent_message_id:
            ids.append(lp.pack.consent_message_id)
        ids.extend(q.message_id for q in lp.pack.questions if q.message_id)
        for s in lp.schemes:
            ids.extend(s.summary_message_ids.values())
        for mid in ids:
            assert resolve_approved_message(mid, "bn", registry.get_message) is not None, mid


@pytest.mark.parametrize(
    "scheme_id,answers,expected",
    [
        ("in_pmjdy", {"is_indian_citizen": True, "age_years": 10}, "likely_eligible"),
        ("in_pmjdy", {"is_indian_citizen": True, "age_years": 9}, "does_not_match"),
        ("in_pmjjby", {"age_years": 50, "has_savings_account": True}, "likely_eligible"),
        ("in_pmjjby", {"age_years": 51, "has_savings_account": True}, "does_not_match"),
        ("in_pmsby", {"age_years": 70, "has_savings_account": True}, "likely_eligible"),
        ("in_pmsby", {"age_years": 71, "has_savings_account": True}, "does_not_match"),
        ("in_apy", {"is_indian_citizen": True, "age_years": 40, "has_savings_account": True, "is_income_taxpayer": False}, "likely_eligible"),
        ("in_apy", {"is_indian_citizen": True, "age_years": 30, "has_savings_account": True, "is_income_taxpayer": True}, "does_not_match"),
    ],
)
def test_bank_pack_thresholds(registry, scheme_id, answers, expected):
    s = _scheme(registry, "india_bank", scheme_id)
    assert evaluate_scheme(s, answers, "en", as_of=AS_OF).status == expected


@pytest.mark.parametrize(
    "scheme_id,answers,expected",
    [
        ("in_post_ssy", {"is_resident_indian": True, "has_girl_child_under_10": True}, "likely_eligible"),
        ("in_post_ssy", {"is_resident_indian": True, "has_girl_child_under_10": False}, "does_not_match"),
        ("in_post_scss", {"is_resident_indian": True, "age_years": 60}, "likely_eligible"),
        ("in_post_scss", {"is_resident_indian": True, "age_years": 57, "is_retired_55_to_60": True}, "likely_eligible"),
        ("in_post_scss", {"is_resident_indian": True, "age_years": 57, "is_retired_55_to_60": False}, "does_not_match"),
        ("in_post_mis", {"is_resident_indian": True, "age_years": 10}, "likely_eligible"),
        ("in_post_ppf", {"is_resident_indian": True}, "likely_eligible"),
    ],
)
def test_post_office_pack_thresholds(registry, scheme_id, answers, expected):
    s = _scheme(registry, "india_post", scheme_id)
    assert evaluate_scheme(s, answers, "hi", as_of=AS_OF).status == expected


@pytest.mark.parametrize(
    "scheme_id,answers,expected",
    [
        ("wb_swasthya_sathi", {"is_wb_resident": True, "gets_govt_medical_allowance": False}, "likely_eligible"),
        ("wb_swasthya_sathi", {"is_wb_resident": True, "gets_govt_medical_allowance": True}, "does_not_match"),
        ("in_pmjay_70plus", {"age_years": 70, "has_cghs_echs_capf": False}, "likely_eligible"),
        ("in_pmjay_70plus", {"age_years": 69, "has_cghs_echs_capf": False}, "does_not_match"),
        ("in_pmjay_70plus", {"age_years": 75, "has_cghs_echs_capf": True}, "does_not_match"),
        ("in_jsy_wb", {"is_pregnant_woman": True, "is_bpl_or_sc_st": True}, "likely_eligible"),
        ("in_jsy_wb", {"is_pregnant_woman": True, "is_bpl_or_sc_st": False}, "does_not_match"),
    ],
)
def test_hospital_pack_thresholds(registry, scheme_id, answers, expected):
    s = _scheme(registry, "wb_hospital", scheme_id)
    assert evaluate_scheme(s, answers, "bn", as_of=AS_OF).status == expected
