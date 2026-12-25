export type Language = "bn" | "hi" | "en";

export type Screen =
  | "language"
  | "service"
  | "consent"
  | "question"
  | "result"
  | "next_step"
  | "hospital_demo";

export type EligibilityStatus =
  | "likely_eligible"
  | "needs_information"
  | "does_not_match"
  | "not_verified";

export type RuleOutcome = "passed" | "failed" | "missing" | "not_verified" | "skipped";

export interface HealthResponse {
  status: "ok";
  sarvam_mode: "mock" | "live";
  packs_loaded: number;
  daily_spend_inr: number;
  daily_spend_cap_inr: number;
}

export interface PackSummary {
  pack_id: string;
  title: string;
  description: string;
  state: string;
  target_group: string;
  supported_languages: Language[];
  version: string;
  last_checked: string;
  scheme_count: number;
}

export interface QuestionView {
  id: string;
  field: string;
  prompt: string;
  help_text?: string | null;
  answer_type: "boolean" | "number" | "integer" | "choice" | "string" | "date";
  choices: { value: string; label: string }[];
  min_value?: number | null;
  max_value?: number | null;
  unit?: string | null;
  requires_confirmation: boolean;
  message_id?: string | null;
}

export interface PendingConfirmation {
  field: string;
  question_id: string;
  proposed_value: unknown;
  transcript?: string | null;
  source: "voice" | "text" | "tap";
  prompt: string;
}

export interface EvidenceItem {
  rule_id: string;
  label: string;
  field?: string | null;
  expected?: unknown;
  actual?: unknown;
  outcome: RuleOutcome;
  note?: string | null;
}

export interface DocumentItem {
  id: string;
  label: string;
  required: boolean;
  note?: string | null;
}

export interface StepItem {
  step_number: number;
  instruction: string;
}

export interface NextStepCard {
  scheme_id: string;
  scheme_name: string;
  apply_location: string;
  application_url: string;
  documents: DocumentItem[];
  steps: StepItem[];
  replay_message_id?: string | null;
}

export interface SchemeEvaluation {
  scheme_id: string;
  scheme_name: string;
  department: string;
  state: string;
  status: EligibilityStatus;
  reason: string;
  source_url?: string | null;
  application_url?: string | null;
  alternate_source_urls: string[];
  verified_at?: string | null;
  effective_from?: string | null;
  effective_until?: string | null;
  version: string;
  verification_note?: string | null;
  evidence: EvidenceItem[];
  next_step_card?: NextStepCard | null;
  result_message_id?: string | null;
}

export interface CreateSessionResponse {
  session_id: string;
  session_token: string;
  pack_id: string;
  language: Language;
  expires_at: string;
  consent_message_id?: string | null;
  first_question?: QuestionView | null;
  results?: SchemeEvaluation[] | null;
}

export interface AnswerResponse {
  session_id: string;
  step: number;
  transcript?: string | null;
  needs_confirmation: boolean;
  pending_confirmation?: PendingConfirmation | null;
  next_question?: QuestionView | null;
  complete: boolean;
  results?: SchemeEvaluation[] | null;
}

export interface SpeakResponse {
  message_id: string;
  language: Language;
  voice: string;
  text: string;
  cache_hit: boolean;
  mocked: boolean;
  audio_base64?: string | null;
  content_type?: string | null;
}

export interface AskResponse {
  session_id?: string | null;
  language: Language;
  question_text: string;
  reply: string;
  sources: string[];
  mocked: boolean;
}

export interface BackResponse {
  session_id: string;
  step: number;
  removed_field?: string | null;
  question?: QuestionView | null;
}

export interface DemoProfileSummary {
  profile_id: string;
  pack_id: string;
  name: string;
  subtitle: Record<Language, string>;
  highlight_stat: string;
  tag: Record<Language, string>;
}

export interface DemoSessionResponse {
  session_id: string;
  session_token: string;
  pack_id: string;
  language: Language;
  profile_id: string;
  profile_name: string;
  expires_at: string;
  results: SchemeEvaluation[];
}
