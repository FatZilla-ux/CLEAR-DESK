"""Deterministic eligibility rule engine.

The LLM never decides eligibility. All decisions come from evaluating versioned
JSON rules here, producing an inspectable evidence trace tied to official sources.
"""

from __future__ import annotations

from datetime import date
from typing import Any

from .schemas import (
    CompositeRule,
    EligibilityStatus,
    EvidenceItem,
    Language,
    LeafRule,
    NextStepCard,
    PackDefinition,
    QuestionCondition,
    QuestionDefinition,
    QuestionView,
    RuleNode,
    RuleOutcome,
    SchemeEvaluation,
    SchemeRecord,
)

MISSING_SENTINEL = object()


def _is_missing(value: Any) -> bool:
    if value is MISSING_SENTINEL or value is None:
        return True
    if isinstance(value, str) and value.strip() == "":
        return True
    return False


def _compare_numeric(actual: Any, op: str, expected: Any) -> RuleOutcome:
    if isinstance(actual, bool) or isinstance(expected, bool):
        return "not_verified"
    try:
        lhs = float(actual)
        rhs = float(expected)
    except (TypeError, ValueError):
        return "not_verified"

    if op == "lt":
        return "passed" if lhs < rhs else "failed"
    if op == "lte":
        return "passed" if lhs <= rhs else "failed"
    if op == "gt":
        return "passed" if lhs > rhs else "failed"
    if op == "gte":
        return "passed" if lhs >= rhs else "failed"
    return "not_verified"


def eval_condition(field: str, op: str, expected: Any, answers: dict[str, Any]) -> RuleOutcome:
    """Evaluate a single atomic comparison with safe missing-value handling."""
    raw = answers.get(field, MISSING_SENTINEL)

    if op == "exists":
        present = not _is_missing(raw)
        want_present = True if expected is None else bool(expected)
        return "passed" if present == want_present else "failed"

    if _is_missing(raw):
        return "missing"

    if op == "eq":
        return "passed" if raw == expected else "failed"
    if op == "neq":
        return "passed" if raw != expected else "failed"
    if op in {"lt", "lte", "gt", "gte"}:
        return _compare_numeric(raw, op, expected)
    if op == "in":
        if not isinstance(expected, list):
            return "not_verified"
        return "passed" if raw in expected else "failed"
    if op == "not_in":
        if not isinstance(expected, list):
            return "not_verified"
        return "passed" if raw not in expected else "failed"
    return "not_verified"


def eval_when(conditions: list[QuestionCondition], answers: dict[str, Any]) -> RuleOutcome:
    """Evaluate applicability guard conditions using three-valued AND."""
    if not conditions:
        return "passed"
    has_missing = False
    for cond in conditions:
        outcome = eval_condition(cond.field, cond.op, cond.value, answers)
        if outcome == "failed":
            return "failed"
        if outcome in {"missing", "not_verified"}:
            has_missing = True
    return "missing" if has_missing else "passed"


def check_scheme_verification(scheme: SchemeRecord, as_of: date) -> str | None:
    """Return a human-readable reason if scheme rules cannot be trusted as active."""
    if not scheme.source_url or not scheme.source_url.startswith("https://"):
        return "missing_source_url"
    if scheme.verified_at is None:
        return "missing_verified_at"
    if scheme.status == "expired":
        return "status_expired"
    if scheme.status == "under_review":
        return "status_under_review"
    if scheme.effective_from is not None and as_of < scheme.effective_from:
        return "not_yet_effective"
    if scheme.effective_until is not None and as_of > scheme.effective_until:
        return "notice_expired"
    return None


_UNVERIFIED_REASONS: dict[str, dict[Language, str]] = {
    "missing_source_url": {
        "en": "Official source link is missing; please check with the help desk.",
        "hi": "आधिकारिक स्रोत लिंक उपलब्ध नहीं है; कृपया सहायता डेस्क से जांचें।",
        "bn": "সরকারি সূত্রের লিংক পাওয়া যায়নি; অনুগ্রহ করে হেল্প ডেস্কে যোগাযোগ করুন।",
    },
    "missing_verified_at": {
        "en": "These rules have not been verified against an official notice yet.",
        "hi": "ये नियम अभी किसी आधिकारिक सूचना से सत्यापित नहीं हुए हैं।",
        "bn": "এই নিয়মগুলি এখনও সরকারি বিজ্ঞপ্তির সঙ্গে যাচাই করা হয়নি।",
    },
    "status_expired": {
        "en": "These rules are expired and need verification against the latest official notice.",
        "hi": "ये नियम समाप्त हो चुके हैं और नवीनतम आधिकारिक सूचना से सत्यापन आवश्यक है।",
        "bn": "এই নিয়মগুলির মেয়াদ শেষ হয়েছে এবং সর্বশেষ সরকারি বিজ্ঞপ্তি থেকে যাচাই প্রয়োজন।",
    },
    "status_under_review": {
        "en": "These rules are currently under review; please verify at the official portal or help desk.",
        "hi": "ये नियम अभी समीक्षाधीन हैं; कृपया आधिकारिक पोर्टल या सहायता डेस्क से पुष्टि करें।",
        "bn": "এই নিয়মগুলি বর্তমানে পর্যালোচনাধীন; অনুগ্রহ করে সরকারি পোর্টাল বা হেল্প ডেস্কে যাচাই করুন।",
    },
    "not_yet_effective": {
        "en": "This notice is not yet active for today's date.",
        "hi": "यह सूचना आज की तिथि से अभी लागू नहीं हुई है।",
        "bn": "এই বিজ্ঞপ্তিটি আজকের তারিখ থেকে এখনও কার্যকর হয়নি।",
    },
    "notice_expired": {
        "en": "The effective date of the verified notice has passed; please check the latest official notice.",
        "hi": "सत्यापित सूचना की अंतिम तिथि बीत चुकी है; कृपया नवीनतम आधिकारिक सूचना देखें।",
        "bn": "যাচাইকৃত বিজ্ঞপ্তির মেয়াদ শেষ হয়েছে; অনুগ্রহ করে সর্বশেষ সরকারি বিজ্ঞপ্তি দেখুন।",
    },
}

_SUMMARY_REASONS: dict[EligibilityStatus, dict[Language, str]] = {
    "likely_eligible": {
        "en": "All verified rule conditions appear to match. Confirm final details on the official portal.",
        "hi": "सभी सत्यापित नियम शर्तें मेल खाती दिखती हैं। आधिकारिक पोर्टल पर अंतिम विवरण की पुष्टि करें।",
        "bn": "সমস্ত যাচাইকৃত নিয়ম শর্ত মিলে যাচ্ছে বলে মনে হচ্ছে। সরকারি পোর্টালে চূড়ান্ত তথ্য নিশ্চিত করুন।",
    },
    "needs_information": {
        "en": "More details are needed to complete the eligibility check.",
        "hi": "पात्रता जांच पूरी करने के लिए और जानकारी की आवश्यकता है।",
        "bn": "যোগ্যতা যাচাই সম্পূর্ণ করতে আরও তথ্য প্রয়োজন।",
    },
    "does_not_match": {
        "en": "One or more required eligibility conditions did not match.",
        "hi": "एक या अधिक आवश्यक पात्रता शर्तें मेल नहीं खाईं।",
        "bn": "এক বা একাধিক প্রয়োজনীয় যোগ্যতার শর্ত মেলেনি।",
    },
    "not_verified": {
        "en": "Eligibility could not be verified reliably. Please confirm with the help desk.",
        "hi": "पात्रता की विश्वसनीय पुष्टि नहीं हो सकी। कृपया सहायता डेस्क से पुष्टि करें।",
        "bn": "যোগ্যতা নির্ভরযোগ্যভাবে যাচাই করা যায়নি। অনুগ্রহ করে হেল্প ডেস্কে যাচাই করুন।",
    },
}


def _evaluate_node(
    node: RuleNode,
    answers: dict[str, Any],
    language: Language,
    evidence: list[EvidenceItem],
    *,
    record_leaf_evidence: bool = True,
) -> RuleOutcome:
    guard = eval_when(node.when, answers)
    if guard == "failed":
        if record_leaf_evidence and isinstance(node, LeafRule):
            evidence.append(
                EvidenceItem(
                    rule_id=node.id,
                    label=node.label.get(language),
                    field=node.field,
                    expected=node.value,
                    actual=answers.get(node.field),
                    outcome="skipped",
                    note=node.note.get(language) if node.note else None,
                )
            )
        return "skipped"

    if isinstance(node, LeafRule):
        if guard == "missing":
            outcome: RuleOutcome = "missing"
        else:
            outcome = eval_condition(node.field, node.op, node.value, answers)
        if record_leaf_evidence:
            evidence.append(
                EvidenceItem(
                    rule_id=node.id,
                    label=node.label.get(language),
                    field=node.field,
                    expected=node.value,
                    actual=answers.get(node.field),
                    outcome=outcome,
                    note=node.note.get(language) if node.note else None,
                )
            )
        return outcome

    assert isinstance(node, CompositeRule)
    if guard == "missing":
        evidence.append(
            EvidenceItem(
                rule_id=node.id,
                label=node.label.get(language),
                outcome="missing",
                note=node.note.get(language) if node.note else None,
            )
        )
        return "missing"

    child_outcomes: list[RuleOutcome] = []
    # For `any` branch groups (e.g., course-level thresholds), only record detailed
    # evidence for active (non-skipped) children so the trace stays concise and readable.
    for child in node.rules:
        child_guard = eval_when(child.when, answers)
        if child_guard == "failed":
            child_outcomes.append("skipped")
            continue
        child_outcome = _evaluate_node(child, answers, language, evidence, record_leaf_evidence=True)
        child_outcomes.append(child_outcome)

    active = [o for o in child_outcomes if o != "skipped"]
    if not active:
        return "missing"

    if node.type == "all":
        if "failed" in active:
            return "failed"
        if "not_verified" in active:
            return "not_verified"
        if "missing" in active:
            return "missing"
        return "passed"

    # node.type == "any"
    if "passed" in active:
        return "passed"
    if "not_verified" in active:
        return "not_verified"
    if "missing" in active:
        return "missing"
    return "failed"


def _build_next_step_card(
    scheme: SchemeRecord,
    answers: dict[str, Any],
    language: Language,
    status: EligibilityStatus,
) -> NextStepCard:
    docs: list[dict[str, Any]] = []
    for doc in scheme.required_documents:
        if doc.when and eval_when(doc.when, answers) != "passed":
            continue
        docs.append(
            {
                "id": doc.id,
                "label": doc.label.get(language),
                "required": doc.required,
                "note": doc.note.get(language) if doc.note else None,
            }
        )

    steps = [
        {"step_number": s.step_number, "instruction": s.instruction.get(language)}
        for s in sorted(scheme.next_steps, key=lambda item: item.step_number)
    ]

    return NextStepCard(
        scheme_id=scheme.scheme_id,
        scheme_name=scheme.name.get(language),
        apply_location=scheme.apply_location.get(language),
        application_url=scheme.application_url,
        documents=docs,
        steps=steps,
        replay_message_id=scheme.summary_message_ids.get(status),
    )


def evaluate_scheme(
    scheme: SchemeRecord,
    answers: dict[str, Any],
    language: Language,
    *,
    as_of: date | None = None,
) -> SchemeEvaluation:
    """Evaluate a single scheme deterministically and return full evidence trace."""
    ref_date = as_of or date.today()
    unverified_code = check_scheme_verification(scheme, ref_date)

    if unverified_code is not None:
        reason = _UNVERIFIED_REASONS[unverified_code][language]
        return SchemeEvaluation(
            scheme_id=scheme.scheme_id,
            scheme_name=scheme.name.get(language),
            department=scheme.department,
            state=scheme.state,
            status="not_verified",
            reason=reason,
            source_url=scheme.source_url,
            application_url=scheme.application_url,
            alternate_source_urls=scheme.alternate_source_urls,
            verified_at=scheme.verified_at,
            effective_from=scheme.effective_from,
            effective_until=scheme.effective_until,
            version=scheme.version,
            verification_note=(
                scheme.verification_note.get(language) if scheme.verification_note else None
            ),
            evidence=[
                EvidenceItem(
                    rule_id="rule_verification_check",
                    label="Scheme verification status",
                    field="status",
                    expected="active & verified within effective dates",
                    actual=f"status={scheme.status}, verified_at={scheme.verified_at}, effective_until={scheme.effective_until}",
                    outcome="not_verified",
                    note=reason,
                )
            ],
            next_step_card=None,
            result_message_id=scheme.summary_message_ids.get("not_verified"),
        )

    evidence: list[EvidenceItem] = []
    outcome = _evaluate_node(scheme.eligibility_rules, answers, language, evidence)

    outcome_to_status: dict[RuleOutcome, EligibilityStatus] = {
        "passed": "likely_eligible",
        "failed": "does_not_match",
        "missing": "needs_information",
        "not_verified": "not_verified",
        "skipped": "needs_information",
    }
    status = outcome_to_status[outcome]

    return SchemeEvaluation(
        scheme_id=scheme.scheme_id,
        scheme_name=scheme.name.get(language),
        department=scheme.department,
        state=scheme.state,
        status=status,
        reason=_SUMMARY_REASONS[status][language],
        source_url=scheme.source_url,
        application_url=scheme.application_url,
        alternate_source_urls=scheme.alternate_source_urls,
        verified_at=scheme.verified_at,
        effective_from=scheme.effective_from,
        effective_until=scheme.effective_until,
        version=scheme.version,
        verification_note=(
            scheme.verification_note.get(language) if scheme.verification_note else None
        ),
        evidence=evidence,
        next_step_card=(
            _build_next_step_card(scheme, answers, language, status)
            if status == "likely_eligible"
            else None
        ),
        result_message_id=scheme.summary_message_ids.get(status),
    )


def question_to_view(question: QuestionDefinition, language: Language) -> QuestionView:
    return QuestionView(
        id=question.id,
        field=question.field,
        prompt=question.prompt.get(language),
        help_text=question.help_text.get(language) if question.help_text else None,
        answer_type=question.answer_type,
        choices=[
            {"value": c.value, "label": c.label.get(language)} for c in question.choices
        ],
        min_value=question.min_value,
        max_value=question.max_value,
        unit=question.unit,
        requires_confirmation=question.requires_confirmation,
        message_id=question.message_id,
    )


def get_next_question(
    pack: PackDefinition,
    answers: dict[str, Any],
    language: Language,
) -> QuestionView | None:
    """Return the next unanswered, visible question in interview order."""
    for question in pack.questions:
        if question.field in answers:
            continue
        if question.show_if and eval_when(question.show_if, answers) != "passed":
            continue
        return question_to_view(question, language)
    return None


def coerce_answer_value(question: QuestionDefinition, raw_value: Any) -> Any:
    """Validate and coerce an answer against its question definition."""
    if question.answer_type == "boolean":
        if isinstance(raw_value, bool):
            return raw_value
        if isinstance(raw_value, str):
            lowered = raw_value.strip().lower()
            if lowered in {"true", "yes", "1", "y"}:
                return True
            if lowered in {"false", "no", "0", "n"}:
                return False
        raise ValueError(f"Expected yes/no boolean value for '{question.field}'.")

    if question.answer_type == "integer":
        if isinstance(raw_value, bool):
            raise ValueError(f"Expected integer value for '{question.field}'.")
        num = int(raw_value)
        if question.min_value is not None and num < question.min_value:
            raise ValueError(f"Value for '{question.field}' must be >= {question.min_value}.")
        if question.max_value is not None and num > question.max_value:
            raise ValueError(f"Value for '{question.field}' must be <= {question.max_value}.")
        return num

    if question.answer_type == "number":
        if isinstance(raw_value, bool):
            raise ValueError(f"Expected numeric value for '{question.field}'.")
        num_f = float(raw_value)
        if question.min_value is not None and num_f < question.min_value:
            raise ValueError(f"Value for '{question.field}' must be >= {question.min_value}.")
        if question.max_value is not None and num_f > question.max_value:
            raise ValueError(f"Value for '{question.field}' must be <= {question.max_value}.")
        return num_f

    if question.answer_type == "choice":
        allowed = {c.value for c in question.choices}
        val = str(raw_value).strip()
        if val not in allowed:
            raise ValueError(f"Invalid choice '{val}' for '{question.field}'. Allowed: {sorted(allowed)}.")
        return val

    if question.answer_type in {"string", "date"}:
        if raw_value is None:
            raise ValueError(f"Expected non-empty value for '{question.field}'.")
        val = str(raw_value).strip()
        if not val:
            raise ValueError(f"Expected non-empty value for '{question.field}'.")
        if question.answer_type == "date":
            date.fromisoformat(val)
        return val

    raise ValueError(f"Unsupported answer_type '{question.answer_type}'.")
