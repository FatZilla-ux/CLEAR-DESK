"""Unit tests for deterministic rule engine operators and security helpers."""

from __future__ import annotations

import pytest
from fastapi import HTTPException

from app.rule_engine import coerce_answer_value, eval_condition
from app.schemas import LocalizedText, QuestionDefinition
from app.security import enforce_spend_cap, hash_token, verify_token


def test_eval_condition_operators():
    answers = {"marks": 60, "state": "WB", "flag": True, "empty": "  "}
    assert eval_condition("marks", "gte", 60, answers) == "passed"
    assert eval_condition("marks", "gt", 60, answers) == "failed"
    assert eval_condition("marks", "lte", 60, answers) == "passed"
    assert eval_condition("marks", "lt", 60, answers) == "failed"
    assert eval_condition("state", "in", ["WB", "AS"], answers) == "passed"
    assert eval_condition("state", "not_in", ["MH", "DL"], answers) == "passed"
    assert eval_condition("flag", "eq", True, answers) == "passed"
    assert eval_condition("flag", "neq", False, answers) == "passed"
    assert eval_condition("missing", "eq", True, answers) == "missing"
    assert eval_condition("empty", "eq", "x", answers) == "missing"
    assert eval_condition("missing", "exists", True, answers) == "failed"
    assert eval_condition("missing", "exists", False, answers) == "passed"


def test_numeric_rejects_boolean_as_number():
    assert eval_condition("flag", "gte", 1, {"flag": True}) == "not_verified"


def test_coerce_answer_value_bounds():
    q = QuestionDefinition(
        id="q_pct",
        field="pct",
        prompt=LocalizedText(en="Pct", hi="प्रतिशत", bn="শতাংশ"),
        answer_type="number",
        min_value=0,
        max_value=100,
    )
    assert coerce_answer_value(q, "60.5") == 60.5
    with pytest.raises(ValueError):
        coerce_answer_value(q, 101)
    with pytest.raises(ValueError):
        coerce_answer_value(q, True)


def test_token_hash_and_constant_time_verify():
    token = "sample-random-token"
    digest = hash_token(token)
    assert digest != token
    assert verify_token(token, digest) is True
    assert verify_token("wrong-token", digest) is False
    assert verify_token(None, digest) is False


def test_spend_cap_blocks_when_exceeded():
    enforce_spend_cap(10.0, 50.0, 5.0)
    with pytest.raises(HTTPException) as exc:
        enforce_spend_cap(49.5, 50.0, 1.0)
    assert exc.value.status_code == 503
