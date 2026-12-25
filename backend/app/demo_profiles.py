"""Whitelisted fictional demo profiles across all 4 civic sectors.

Each card runs through the real deterministic FastAPI rule engine (0 Sarvam credits).
"""

from __future__ import annotations

from typing import Any

from .schemas import DemoProfileSummary, LocalizedText

DEMO_PROFILES: dict[str, dict[str, Any]] = {
    "imran_student": {
        "pack_id": "wb_students",
        "name": "Imran, 20 · Student",
        "subtitle": LocalizedText(
            en="B.Tech · 57% · Minority · Gap",
            hi="B.Tech · 57% · अल्पसंख्यक · गैप",
            bn="B.Tech · ৫৭% · সংখ্যালঘু · গ্যাপ",
        ),
        "highlight_stat": "₹2.1L",
        "tag": LocalizedText(
            en="Aikyashree + WBSCC",
            hi="ऐक्यश्री + WBSCC",
            bn="ঐক্যশ্রী + WBSCC",
        ),
        "answers": {
            "is_wb_domicile": True,
            "wb_residency_10_years": True,
            "studying_in_wb_regular_course": True,
            "is_minority_community": True,
            "social_category": "general",
            "gender": "male",
            "age_years": 20,
            "receives_other_govt_scholarship": False,
            "course_level": "ug_engineering",
            "last_exam_percentage": 57.0,
            "annual_family_income_inr": 210000,
            "has_year_gap": True,
        },
    },
    "sunita_bank": {
        "pack_id": "india_bank",
        "name": "Sunita, 34 · Bank",
        "subtitle": LocalizedText(
            en="Account · Non-taxpayer",
            hi="खाताधारक · गैर-आयकरदाता",
            bn="অ্যাকাউন্টধারী · করদাতা নন",
        ),
        "highlight_stat": "₹20/yr",
        "tag": LocalizedText(
            en="PMJDY · Cover · APY",
            hi="PMJDY · बीमा · APY",
            bn="PMJDY · বিমা · APY",
        ),
        "answers": {
            "is_indian_citizen": True,
            "age_years": 34,
            "has_savings_account": True,
            "is_income_taxpayer": False,
        },
    },
    "mohan_post": {
        "pack_id": "india_post",
        "name": "Mohan, 62 · Post Office",
        "subtitle": LocalizedText(
            en="Senior · Daughter <10? No",
            hi="वरिष्ठ नागरिक · भारतीय निवासी",
            bn="প্রবীণ নাগরিক · ভারতীয়",
        ),
        "highlight_stat": "62 yrs",
        "tag": LocalizedText(
            en="SCSS · MIS · PPF",
            hi="SCSS · MIS · PPF",
            bn="SCSS · MIS · PPF",
        ),
        "answers": {
            "is_resident_indian": True,
            "age_years": 62,
            "has_girl_child_under_10": False,
        },
    },
    "lakshmi_hospital": {
        "pack_id": "wb_hospital",
        "name": "Lakshmi, 72 · Hospital",
        "subtitle": LocalizedText(
            en="WB resident · No govt med",
            hi="WB निवासी · वरिष्ठ नागरिक",
            bn="WB বাসিন্দা · প্রবীণ নাগরিক",
        ),
        "highlight_stat": "₹5L cover",
        "tag": LocalizedText(
            en="Swasthya Sathi · 70+",
            hi="स्वास्थ्य साथी · 70+",
            bn="স্বাস্থ্য সাথী · ৭০+",
        ),
        "answers": {
            "is_wb_resident": True,
            "age_years": 72,
            "gets_govt_medical_allowance": False,
            "has_cghs_echs_capf": False,
            "is_pregnant_woman": False,
        },
    },
}


def list_demo_summaries() -> list[DemoProfileSummary]:
    return [
        DemoProfileSummary(
            profile_id=pid,
            pack_id=str(meta["pack_id"]),
            name=meta["name"],
            subtitle=meta["subtitle"],
            highlight_stat=meta["highlight_stat"],
            tag=meta["tag"],
        )
        for pid, meta in DEMO_PROFILES.items()
    ]
