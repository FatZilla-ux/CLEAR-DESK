import type {
  AnswerResponse,
  AskResponse,
  BackResponse,
  CreateSessionResponse,
  DemoProfileSummary,
  DemoSessionResponse,
  HealthResponse,
  Language,
  PackSummary,
  SpeakResponse,
} from "./types";

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").trim().replace(/\/+$/, "");

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function parseJsonOrThrow<T>(resp: Response): Promise<T> {
  if (!resp.ok) {
    let detail = `Request failed (${resp.status})`;
    try {
      const data = await resp.json();
      if (typeof data?.detail === "string") {
        detail = data.detail;
      }
    } catch {
      // ignore non-JSON error bodies
    }
    throw new ApiError(detail, resp.status);
  }
  return resp.json() as Promise<T>;
}

export async function fetchHealth(): Promise<HealthResponse> {
  const resp = await fetch(apiUrl("/health"));
  return parseJsonOrThrow<HealthResponse>(resp);
}

export async function fetchPacks(language: Language): Promise<PackSummary[]> {
  const resp = await fetch(apiUrl(`/v1/packs?language=${encodeURIComponent(language)}`));
  return parseJsonOrThrow<PackSummary[]>(resp);
}

export async function createSession(
  packId: string,
  language: Language,
  consentAccepted: boolean,
): Promise<CreateSessionResponse> {
  const resp = await fetch(apiUrl("/v1/sessions"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      pack_id: packId,
      language,
      consent_accepted: consentAccepted,
    }),
  });
  return parseJsonOrThrow<CreateSessionResponse>(resp);
}

export async function submitJsonAnswer(
  sessionId: string,
  token: string,
  payload: {
    value?: unknown;
    confirm_pending?: boolean;
    confirmed?: boolean;
    source?: "tap" | "text";
  },
): Promise<AnswerResponse> {
  const resp = await fetch(apiUrl(`/v1/sessions/${encodeURIComponent(sessionId)}/answer`), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<AnswerResponse>(resp);
}

export async function submitVoiceAnswer(
  sessionId: string,
  token: string,
  blob: Blob,
  filename = "clip.wav",
): Promise<AnswerResponse> {
  const form = new FormData();
  form.append("file", blob, filename);
  const resp = await fetch(apiUrl(`/v1/sessions/${encodeURIComponent(sessionId)}/answer`), {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  return parseJsonOrThrow<AnswerResponse>(resp);
}

export async function requestSpeech(
  messageId: string,
  language: Language,
): Promise<SpeakResponse> {
  const resp = await fetch(apiUrl("/v1/speak"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message_id: messageId, language }),
  });
  return parseJsonOrThrow<SpeakResponse>(resp);
}

export async function deleteSession(
  sessionId: string,
  token: string,
): Promise<{ session_id: string; deleted: boolean; message: string }> {
  const resp = await fetch(apiUrl(`/v1/sessions/${encodeURIComponent(sessionId)}`), {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow(resp);
}

export async function goBackOneStep(
  sessionId: string,
  token: string,
): Promise<BackResponse> {
  const resp = await fetch(apiUrl(`/v1/sessions/${encodeURIComponent(sessionId)}/back`), {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow<BackResponse>(resp);
}

export async function askAssistantText(
  sessionId: string,
  token: string,
  question: string,
): Promise<AskResponse> {
  const resp = await fetch(apiUrl(`/v1/sessions/${encodeURIComponent(sessionId)}/ask`), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ question }),
  });
  return parseJsonOrThrow<AskResponse>(resp);
}

export async function askAssistantVoice(
  sessionId: string,
  token: string,
  blob: Blob,
  filename = "question.webm",
): Promise<AskResponse> {
  const form = new FormData();
  form.append("file", blob, filename);
  const resp = await fetch(apiUrl(`/v1/sessions/${encodeURIComponent(sessionId)}/ask`), {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  return parseJsonOrThrow<AskResponse>(resp);
}

export async function askPublicAssistantText(
  question: string,
  language: Language,
  packId = "wb_students",
): Promise<AskResponse> {
  const resp = await fetch(apiUrl("/v1/ask"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, language, pack_id: packId }),
  });
  return parseJsonOrThrow<AskResponse>(resp);
}

export async function askPublicAssistantVoice(
  blob: Blob,
  language: Language,
  filename = "question.webm",
): Promise<AskResponse> {
  const form = new FormData();
  form.append("file", blob, filename);
  form.append("language", language);
  const resp = await fetch(apiUrl("/v1/ask"), {
    method: "POST",
    body: form,
  });
  return parseJsonOrThrow<AskResponse>(resp);
}

export async function fetchDemoProfiles(): Promise<DemoProfileSummary[]> {
  const resp = await fetch(apiUrl("/v1/demo-profiles"));
  return parseJsonOrThrow<DemoProfileSummary[]>(resp);
}

export async function startDemoSession(
  profileId: string,
  language: Language,
  packId = "wb_students",
): Promise<DemoSessionResponse> {
  const resp = await fetch(apiUrl("/v1/demo-session"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      pack_id: packId,
      language,
      profile_id: profileId,
    }),
  });
  return parseJsonOrThrow<DemoSessionResponse>(resp);
}
