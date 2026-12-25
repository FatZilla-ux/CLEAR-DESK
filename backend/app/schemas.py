"""Pydantic v2 schemas for rule packs, eligibility evaluation, and REST API."""

from __future__ import annotations

from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator, model_validator

Language = Literal["bn", "hi", "en"]
SchemeStatus = Literal["active", "expired", "under_review"]
EligibilityStatus = Literal[
    "likely_eligible",
    "needs_information",
    "does_not_match",
    "not_verified",
]
RuleOutcome = Literal["passed", "failed", "missing", "not_verified", "skipped"]
AnswerType = Literal["boolean", "number", "integer", "choice", "string", "date"]
RuleOperator = Literal[
    "eq",
    "neq",
    "lt",
    "lte",
    "gt",
    "gte",
    "in",
    "not_in",
    "exists",
]


class LocalizedText(BaseModel):
    en: str = Field(min_length=1)
    hi: str = Field(min_length=1)
    bn: str = Field(min_length=1)

    def get(self, lang: Language) -> str:
        return getattr(self, lang)


class ChoiceOption(BaseModel):
    value: str = Field(min_length=1)
    label: LocalizedText


class QuestionCondition(BaseModel):
    field: str
    op: RuleOperator
    value: Any = None


class QuestionDefinition(BaseModel):
    id: str = Field(min_length=1)
    field: str = Field(min_length=1)
    prompt: LocalizedText
    help_text: LocalizedText | None = None
    answer_type: AnswerType
    choices: list[ChoiceOption] = Field(default_factory=list)
    min_value: float | None = None
    max_value: float | None = None
    unit: str | None = None
    requires_confirmation: bool = False
    message_id: str | None = None
    show_if: list[QuestionCondition] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_choices_for_choice_type(self) -> QuestionDefinition:
        if self.answer_type == "choice" and not self.choices:
            raise ValueError(f"Question '{self.id}' with answer_type='choice' must define choices.")
        return self


class LeafRule(BaseModel):
    type: Literal["condition"] = "condition"
    id: str = Field(min_length=1)
    label: LocalizedText
    field: str = Field(min_length=1)
    op: RuleOperator
    value: Any = None
    note: LocalizedText | None = None
    fail_message_id: str | None = None
    when: list[QuestionCondition] = Field(default_factory=list)


class CompositeRule(BaseModel):
    type: Literal["all", "any"]
    id: str = Field(min_length=1)
    label: LocalizedText
    rules: list[RuleNode] = Field(min_length=1)
    note: LocalizedText | None = None
    when: list[QuestionCondition] = Field(default_factory=list)


RuleNode = LeafRule | CompositeRule
CompositeRule.model_rebuild()


class DocumentRequirement(BaseModel):
    id: str = Field(min_length=1)
    label: LocalizedText
    required: bool = True
    note: LocalizedText | None = None
    when: list[QuestionCondition] = Field(default_factory=list)


class NextStepItem(BaseModel):
    step_number: int = Field(ge=1)
    instruction: LocalizedText


class SchemeRecord(BaseModel):
    """Schema matching Section 4 of the Haq Finder PRD."""

    scheme_id: str = Field(min_length=1)
    name: LocalizedText
    department: str = Field(min_length=1)
    state: str = Field(min_length=1)
    eligibility_rules: CompositeRule
    required_documents: list[DocumentRequirement] = Field(min_length=1)
    application_url: str = Field(min_length=1)
    source_url: str = Field(min_length=1)
    alternate_source_urls: list[str] = Field(default_factory=list)
    verified_at: date | None = None
    effective_from: date | None = None
    effective_until: date | None = None
    version: str = Field(min_length=1)
    status: SchemeStatus
    verification_note: LocalizedText | None = None
    apply_location: LocalizedText
    next_steps: list[NextStepItem] = Field(min_length=1)
    summary_message_ids: dict[EligibilityStatus, str] = Field(default_factory=dict)

    @field_validator("application_url", "source_url")
    @classmethod
    def must_be_https_url(cls, v: str) -> str:
        if not v.startswith("https://"):
            raise ValueError(f"URL must start with https:// (got {v!r})")
        return v


class PackDefinition(BaseModel):
    pack_id: str = Field(min_length=1)
    title: LocalizedText
    description: LocalizedText
    state: str = Field(min_length=1)
    target_group: str = Field(min_length=1)
    supported_languages: list[Language] = Field(min_length=1)
    version: str = Field(min_length=1)
    last_checked: date
    questions: list[QuestionDefinition] = Field(min_length=1)
    scheme_files: list[str] = Field(min_length=1)
    consent_message_id: str | None = None


class MessageCatalogEntry(BaseModel):
    message_id: str = Field(min_length=1)
    text: LocalizedText
    category: Literal["system", "question", "result", "error", "consent", "next_step"] = "system"


class LoadedPack(BaseModel):
    pack: PackDefinition
    schemes: list[SchemeRecord]
    messages: dict[str, MessageCatalogEntry]


# ---------------------------------------------------------------------------
# API Request / Response Models
# ---------------------------------------------------------------------------


class PackSummary(BaseModel):
    pack_id: str
    title: str
    description: str
    state: str
    target_group: str
    supported_languages: list[Language]
    version: str
    last_checked: date
    scheme_count: int


class QuestionView(BaseModel):
    id: str
    field: str
    prompt: str
    help_text: str | None = None
    answer_type: AnswerType
    choices: list[dict[str, str]] = Field(default_factory=list)
    min_value: float | None = None
    max_value: float | None = None
    unit: str | None = None
    requires_confirmation: bool = False
    message_id: str | None = None


class EvidenceItem(BaseModel):
    rule_id: str
    label: str
    field: str | None = None
    expected: Any = None
    actual: Any = None
    outcome: RuleOutcome
    note: str | None = None


class NextStepCard(BaseModel):
    scheme_id: str
    scheme_name: str
    apply_location: str
    application_url: str
    documents: list[dict[str, Any]]
    steps: list[dict[str, Any]]
    replay_message_id: str | None = None


class SchemeEvaluation(BaseModel):
    scheme_id: str
    scheme_name: str
    department: str
    state: str
    status: EligibilityStatus
    reason: str
    source_url: str | None = None
    application_url: str | None = None
    alternate_source_urls: list[str] = Field(default_factory=list)
    verified_at: date | None = None
    effective_from: date | None = None
    effective_until: date | None = None
    version: str
    verification_note: str | None = None
    evidence: list[EvidenceItem]
    next_step_card: NextStepCard | None = None
    result_message_id: str | None = None


class PendingConfirmation(BaseModel):
    field: str
    question_id: str
    proposed_value: Any
    transcript: str | None = None
    source: Literal["voice", "text", "tap"]
    prompt: str


class CreateSessionRequest(BaseModel):
    pack_id: str = Field(min_length=1, max_length=100)
    language: Language
    consent_accepted: bool = Field(
        default=False,
        description="User must acknowledge consent before recording or submitting data.",
    )


class CreateSessionResponse(BaseModel):
    session_id: str
    session_token: str
    pack_id: str
    language: Language
    expires_at: datetime
    consent_message_id: str | None = None
    first_question: QuestionView | None = None
    results: list[SchemeEvaluation] | None = None


class AnswerRequest(BaseModel):
    """JSON body for tap/text submission or confirming a pending transcript."""

    value: Any = None
    confirm_pending: bool = False
    confirmed: bool = False
    source: Literal["tap", "text"] = "tap"


class AnswerResponse(BaseModel):
    session_id: str
    step: int
    transcript: str | None = None
    needs_confirmation: bool = False
    pending_confirmation: PendingConfirmation | None = None
    next_question: QuestionView | None = None
    complete: bool = False
    results: list[SchemeEvaluation] | None = None


class SpeakRequest(BaseModel):
    """Strictly accepts approved message IDs — never free text from the client."""

    message_id: str = Field(min_length=1, max_length=120)
    language: Language


class SpeakResponse(BaseModel):
    message_id: str
    language: Language
    voice: str
    text: str
    cache_hit: bool
    mocked: bool
    audio_base64: str | None = None
    content_type: str | None = None


class DeleteSessionResponse(BaseModel):
    session_id: str
    deleted: bool
    message: str


class DocumentCheckResponse(BaseModel):
    session_id: str
    found_items: list[str]
    missing_items: list[str]
    mocked: bool = False


class AskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=500)


class PublicAskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=500)
    language: Language = "en"
    pack_id: str = Field(default="wb_students", min_length=1, max_length=100)


class AskResponse(BaseModel):
    session_id: str | None = None
    language: Language
    question_text: str
    reply: str
    sources: list[str] = Field(default_factory=list)
    mocked: bool = False


class BackResponse(BaseModel):
    session_id: str
    step: int
    removed_field: str | None = None
    question: QuestionView | None = None


class DemoProfileSummary(BaseModel):
    profile_id: str
    pack_id: str
    name: str
    subtitle: LocalizedText
    highlight_stat: str
    tag: LocalizedText


class DemoSessionRequest(BaseModel):
    pack_id: str = Field(default="wb_students", min_length=1, max_length=100)
    language: Language
    profile_id: str = Field(min_length=1, max_length=80)


class DemoSessionResponse(BaseModel):
    session_id: str
    session_token: str
    pack_id: str
    language: Language
    profile_id: str
    profile_name: str
    expires_at: datetime
    results: list[SchemeEvaluation]


class HealthResponse(BaseModel):
    status: Literal["ok"]
    sarvam_mode: Literal["mock", "live"]
    packs_loaded: int
    daily_spend_inr: float
    daily_spend_cap_inr: float
