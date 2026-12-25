import { useEffect, useMemo, useRef, useState } from "react";
import { animate, stagger } from "animejs";
import { Check, ChevronDown, ChevronUp, Mic, Printer, Volume2 } from "lucide-react";
import { HOSPITAL_DEMO_STEPS } from "../hospitalDemo";
import { ArrowRightIcon, ArrowUpRightIcon, CloseXIcon, CrossfadeIcon } from "./Icons";
import { PillButton } from "./PillButton";
import { VoiceWave } from "./VoiceWave";
import { triggerPulse } from "../utils/motion";
import type {
  Language,
  NextStepCard,
  PackSummary,
  PendingConfirmation,
  QuestionView,
  SchemeEvaluation,
} from "../types";
import type { UiStrings } from "../i18n";

export type WorkspaceMode = "consent" | "question" | "result" | "checklist" | "hospital_guide";

interface GuidedWorkspaceProps {
  open: boolean;
  mode: WorkspaceMode;
  t: UiStrings;
  language: Language;
  loading: boolean;
  pack: PackSummary | null;
  step: number;
  question: QuestionView | null;
  pending: PendingConfirmation | null;
  results: SchemeEvaluation[] | null;
  selectedCard: NextStepCard | null;
  spokenPreview: string | null;
  error: string | null;
  isDemoMode: boolean;
  bannerNote: string | null;
  onClose: () => void;
  onAcceptConsent: () => void;
  onReplay: (messageId: string) => void;
  onSubmitValue: (value: unknown, source?: "tap" | "text") => void;
  onConfirmPending: (overrideValue?: unknown) => void;
  onCancelPending: () => void;
  onSubmitVoice: (blob: Blob, filename: string) => void;
  onGoBackStep: () => void;
  onClearWithUndo: () => void;
  onOpenChecklist: (schemeId: string) => void;
  onBackToResults: () => void;
  onOpenHospitalGuide: () => void;
  onNotifyUndo: (msg: string, undoFn: () => void) => void;
}

function getFormatHint(question: QuestionView): string {
  if (question.answer_type === "integer" && question.unit === "yrs") {
    return `Format: whole years between ${question.min_value ?? 0} and ${question.max_value ?? 110}, e.g. 18`;
  }
  if (question.answer_type === "integer" && question.unit === "INR") {
    return "Format: total yearly rupees (numbers only), e.g. 180000";
  }
  if (question.answer_type === "number" && question.unit === "%") {
    return "Format: percentage 0 to 100, e.g. 72.5";
  }
  if (question.answer_type === "choice") {
    return "Choose one option below";
  }
  if (question.answer_type === "boolean") {
    return "Tap Yes or No — or hold the microphone button";
  }
  return "Enter your answer clearly below";
}

export function GuidedWorkspace({
  open,
  mode,
  t,
  language,
  loading,
  pack,
  step,
  question,
  pending,
  results,
  selectedCard,
  spokenPreview,
  error,
  isDemoMode,
  bannerNote,
  onClose,
  onAcceptConsent,
  onReplay,
  onSubmitValue,
  onConfirmPending,
  onCancelPending,
  onSubmitVoice,
  onGoBackStep,
  onClearWithUndo,
  onOpenChecklist,
  onBackToResults,
  onOpenHospitalGuide,
  onNotifyUndo,
}: GuidedWorkspaceProps) {
  const [textVal, setTextVal] = useState("");
  const [editVal, setEditVal] = useState("");
  const [autoRead, setAutoRead] = useState(false);
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [resultFilter, setResultFilter] = useState<"all" | "eligible" | "differences">("all");
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});
  const [checkedHospital, setCheckedHospital] = useState<Record<string, boolean>>({});

  const panelRef = useRef<HTMLDivElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    setTextVal("");
    setMicNote(null);
    if (open && mode === "question" && autoRead && question?.message_id) {
      onReplay(question.message_id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question?.id, autoRead, open, mode]);

  useEffect(() => {
    if (pending) {
      setEditVal(
        pending.proposed_value === null || pending.proposed_value === undefined
          ? ""
          : String(pending.proposed_value),
      );
    }
  }, [pending]);

  useEffect(() => {
    if (results && results.length > 0 && !expandedId) {
      const firstMatch = results.find((r) => r.status === "likely_eligible") ?? results[0];
      setExpandedId(firstMatch.scheme_id);
    }
  }, [results, expandedId]);

  // anime.js step slide-in for each new question
  useEffect(() => {
    if (!open || mode !== "question" || !question?.id) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const stage = panelRef.current?.querySelector(".ws-question-stage");
    if (!stage) return;
    const anim = animate(stage, {
      translateX: [18, 0],
      opacity: [0, 1],
      duration: 360,
      ease: "outCubic",
    });
    return () => {
      anim.revert();
    };
  }, [open, mode, question?.id]);

  // anime.js cascade for result scheme cards
  useEffect(() => {
    if (!open || mode !== "result" || !results?.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cards = panelRef.current?.querySelectorAll(".ws-scheme-card");
    if (!cards?.length) return;
    const anim = animate(cards, {
      translateY: [16, 0],
      opacity: [0, 1],
      duration: 420,
      delay: stagger(55),
      ease: "outCubic",
    });
    return () => {
      anim.revert();
    };
  }, [open, mode, results, resultFilter]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  const filteredResults = useMemo(() => {
    if (!results) return [];
    const order = { likely_eligible: 0, needs_information: 1, not_verified: 2, does_not_match: 3 };
    const sorted = [...results].sort((a, b) => order[a.status] - order[b.status]);
    if (resultFilter === "eligible") {
      return sorted.filter((r) => r.status === "likely_eligible");
    }
    if (resultFilter === "differences") {
      return sorted.filter((r) => r.status !== "likely_eligible");
    }
    return sorted;
  }, [results, resultFilter]);

  if (!open) return null;

  const filterIdx = resultFilter === "all" ? 0 : resultFilter === "eligible" ? 1 : 2;
  const stageIdx = mode === "consent" ? 0 : mode === "question" ? 1 : mode === "result" ? 2 : 3;

  async function startRec() {
    if (loading || listening) return;
    setMicNote(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setMicNote(t.micFallback);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "";
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        stream.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
        if (blob.size > 0) onSubmitVoice(blob, "voice.webm");
      };
      recorderRef.current = recorder;
      recorder.start();
      setListening(true);
    } catch {
      setMicNote(t.micFallback);
    }
  }

  function stopRec() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setListening(false);
  }

  function toggleDoc(id: string) {
    const prev = Boolean(checkedDocs[id]);
    setCheckedDocs((cur) => ({ ...cur, [id]: !prev }));
    onNotifyUndo(!prev ? "Marked paper as ready" : "Unchecked paper", () => {
      setCheckedDocs((cur) => ({ ...cur, [id]: prev }));
    });
  }

  function toggleHospital(id: string) {
    const prev = Boolean(checkedHospital[id]);
    setCheckedHospital((cur) => ({ ...cur, [id]: !prev }));
    onNotifyUndo(!prev ? "Hospital step marked done" : "Step marked not done", () => {
      setCheckedHospital((cur) => ({ ...cur, [id]: prev }));
    });
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={pack?.title ?? "Guided Check"}
      onClick={onClose}
    >
      <div
        ref={panelRef}
        className="workspace-panel"
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="close-circle no-print" onClick={onClose} aria-label="Close dialog">
          <CloseXIcon size={15} />
        </button>

        {mode !== "hospital_guide" && (
          <div className="workspace-step-bar no-print" aria-label="Step progress">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={`ws-seg ${i < stageIdx ? "done" : i === stageIdx ? "active" : ""}`}
              />
            ))}
          </div>
        )}

        {bannerNote && (
          <div className="ws-hint" style={{ background: "var(--surface)", borderLeft: "3px solid var(--accent)" }}>
            {bannerNote}
          </div>
        )}

        {spokenPreview && (
          <div className="ws-hint" style={{ border: "1px solid var(--line)" }}>
            <strong>{t.speakMockNotice}</strong> {spokenPreview}
          </div>
        )}

        {error && <div className="error-note" style={{ marginBottom: "0.9rem" }}>{error}</div>}

        {/* Skeleton handoff while loading initial data */}
        {loading && mode !== "result" && mode !== "checklist" && mode !== "hospital_guide" && (
          <div className="skeleton-stack" aria-busy="true">
            <div className="skel-line h-lg" />
            <div className="skel-line" style={{ width: "60%" }} />
            <div className="skel-line h-btn" />
            <div className="skel-line h-btn" />
          </div>
        )}

        {/* CONSENT */}
        {mode === "consent" && !loading && (
          <div>
            <span className="eyebrow" style={{ marginBottom: "0.75rem" }}>
              <span className="dot" /> {t.consentEyebrow}
            </span>
            <h2 className="ws-title">{pack?.title}</h2>
            <p className="muted-text" style={{ fontSize: "0.94rem", marginBottom: "1.25rem" }}>
              {t.consentTitle}
            </p>
            <div style={{ display: "grid", gap: "0.65rem", marginBottom: "1.5rem" }}>
              <div className="ws-diff-row">{t.consentPoint1}</div>
              <div className="ws-diff-row">{t.consentPoint2}</div>
              <div className="ws-diff-row">{t.consentPoint3}</div>
            </div>
            <div className="row-flex">
              <PillButton variant="dark" arrow="right" loading={loading} loadingText="Starting…" onClick={onAcceptConsent}>
                Agree & start checking
              </PillButton>
              <PillButton variant="outline" onClick={() => onReplay("sys_consent")}>
                <Volume2 size={16} /> Read promise aloud
              </PillButton>
              {pack?.pack_id === "wb_hospital" && (
                <PillButton variant="light" onClick={onOpenHospitalGuide}>
                  Open hospital checklist
                </PillButton>
              )}
            </div>
          </div>
        )}

        {/* QUESTION */}
        {mode === "question" && question && !loading && (
          <div className="ws-question-stage">
            <div className="row-flex" style={{ justifyContent: "space-between", marginBottom: "0.75rem", paddingRight: "2.5rem" }}>
              <span className="eyebrow">
                <span className="dot" /> {t.stepLabel} {step + 1}
              </span>
              <div className="row-flex">
                {step > 0 && (
                  <button type="button" className="inline-link-pill" onClick={onGoBackStep}>
                    ← {t.changePrevious}
                  </button>
                )}
                {question.message_id && (
                  <>
                    <button type="button" className="inline-link-pill" onClick={() => onReplay(question.message_id!)}>
                      <Volume2 size={13} /> {t.replayAudio}
                    </button>
                    <button
                      type="button"
                      className={`inline-link-pill ${autoRead ? "pulse-confirm" : ""}`}
                      style={autoRead ? { background: "var(--ink)", color: "#fff" } : undefined}
                      onClick={() => setAutoRead((v) => !v)}
                    >
                      {autoRead ? t.autoReadOn : t.autoReadOff}
                    </button>
                  </>
                )}
                <button type="button" className="inline-link-pill" onClick={onClearWithUndo}>
                  {t.deleteData}
                </button>
              </div>
            </div>

            <h2 className="ws-title">{question.prompt}</h2>
            {question.help_text && <div className="ws-hint">{question.help_text}</div>}

            {pending ? (
              <div style={{ border: "1px solid var(--ink)", borderRadius: "var(--radius-card-sm)", padding: "1.1rem", background: "var(--surface)" }}>
                <strong style={{ display: "block", marginBottom: "0.4rem" }}>{t.confirmHeading}</strong>
                {pending.transcript && (
                  <div className="ws-hint" style={{ background: "#fff", marginBottom: "0.7rem" }}>
                    “{pending.transcript}”
                  </div>
                )}
                <span className="format-hint">{t.confirmEditLabel}</span>
                {question.answer_type === "boolean" ? (
                  <div className="ws-choice-grid two-col">
                    <button type="button" className="ws-choice-btn" onClick={() => onConfirmPending(true)}>
                      {t.yes}
                    </button>
                    <button type="button" className="ws-choice-btn" onClick={() => onConfirmPending(false)}>
                      {t.no}
                    </button>
                  </div>
                ) : question.answer_type === "choice" ? (
                  <div className="ws-choice-grid">
                    {question.choices.map((c) => (
                      <button key={c.value} type="button" className="ws-choice-btn" onClick={() => onConfirmPending(c.value)}>
                        {c.label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="ws-input-row">
                    <input
                      className="ws-input"
                      type="number"
                      step={question.answer_type === "integer" ? "1" : "0.01"}
                      value={editVal}
                      onChange={(e) => setEditVal(e.target.value)}
                    />
                    {question.unit && <span className="ws-unit">{question.unit}</span>}
                  </div>
                )}
                <div className="row-flex">
                  {question.answer_type !== "boolean" && question.answer_type !== "choice" && (
                    <PillButton
                      variant="dark"
                      arrow="right"
                      onClick={() => {
                        triggerPulse(panelRef.current);
                        onConfirmPending(editVal.trim() === "" ? undefined : Number(editVal));
                      }}
                    >
                      Save & continue
                    </PillButton>
                  )}
                  <PillButton variant="outline" onClick={onCancelPending}>
                    Enter again
                  </PillButton>
                </div>
              </div>
            ) : (
              <>
                <span className="format-hint">{getFormatHint(question)}</span>

                {question.answer_type === "boolean" && (
                  <div className="ws-choice-grid two-col">
                    <button
                      type="button"
                      className="ws-choice-btn"
                      onClick={() => {
                        triggerPulse(panelRef.current);
                        onSubmitValue(true, "tap");
                      }}
                    >
                      {t.yes}
                    </button>
                    <button
                      type="button"
                      className="ws-choice-btn"
                      onClick={() => {
                        triggerPulse(panelRef.current);
                        onSubmitValue(false, "tap");
                      }}
                    >
                      {t.no}
                    </button>
                  </div>
                )}

                {question.answer_type === "choice" && (
                  <div className="ws-choice-grid">
                    {question.choices.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        className="ws-choice-btn"
                        onClick={() => {
                          triggerPulse(panelRef.current);
                          onSubmitValue(c.value, "tap");
                        }}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                )}

                {(question.answer_type === "number" ||
                  question.answer_type === "integer" ||
                  question.answer_type === "string" ||
                  question.answer_type === "date") && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const raw = textVal.trim();
                      if (!raw) return;
                      triggerPulse(panelRef.current);
                      onSubmitValue(
                        question.answer_type === "number" || question.answer_type === "integer"
                          ? Number(raw)
                          : raw,
                        "text",
                      );
                    }}
                  >
                    <div className="ws-input-row">
                      <input
                        className="ws-input"
                        type={question.answer_type === "date" ? "date" : "number"}
                        step={question.answer_type === "integer" ? "1" : "any"}
                        min={question.min_value ?? undefined}
                        max={question.max_value ?? undefined}
                        value={textVal}
                        onChange={(e) => setTextVal(e.target.value)}
                        placeholder={question.unit ? `e.g. ${question.unit === "%" ? "72.5" : question.unit === "INR" ? "180000" : "18"}` : ""}
                      />
                      {question.unit && <span className="ws-unit">{question.unit}</span>}
                    </div>
                    <PillButton type="submit" variant="dark" arrow="right" disabled={!textVal.trim()}>
                      Save & see next question
                    </PillButton>
                  </form>
                )}

                {micNote && <div className="error-note" style={{ marginTop: "0.75rem" }}>{micNote}</div>}

                <div className="row-flex" style={{ marginTop: "1rem", borderTop: "1px solid var(--line)", paddingTop: "1rem" }}>
                  <button
                    type="button"
                    className="pill-btn outline"
                    style={{
                      background: listening ? "var(--accent)" : "#fff",
                      color: listening ? "#fff" : "var(--fg)",
                    }}
                    onPointerDown={startRec}
                    onPointerUp={stopRec}
                    onPointerLeave={() => listening && stopRec()}
                    onPointerCancel={() => listening && stopRec()}
                  >
                    <Mic size={16} />
                    <span>{listening ? t.listening : t.holdToTalk}</span>
                    {listening && <VoiceWave active tone="light" bars={4} />}
                  </button>

                  {isDemoMode && (
                    <button
                      type="button"
                      className="inline-link-pill"
                      onClick={() => {
                        const wav = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x24, 0, 0, 0, 0x57, 0x41, 0x56, 0x45]);
                        onSubmitVoice(new Blob([wav], { type: "audio/wav" }), "sample.wav");
                      }}
                    >
                      {t.trySampleVoice}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* RESULTS — Highlight differences only + Expand same element */}
        {mode === "result" && results && (
          <div>
            <span className="eyebrow" style={{ marginBottom: "0.6rem" }}>
              <span className="dot" /> {t.resultEyebrow}
            </span>
            <h2 className="ws-title">
              {results.length} {t.allSchemesTitle}
            </h2>

            {/* Tap pill glide filter */}
            <div className="glide-group" style={{ marginBottom: "1.1rem", width: "100%", maxWidth: "24rem" }}>
              <span
                className="glide-thumb"
                style={{
                  width: "calc((100% - 6px) / 3)",
                  transform: `translateX(${filterIdx * 100}%)`,
                }}
                aria-hidden="true"
              />
              <button
                type="button"
                className={`glide-btn ${resultFilter === "all" ? "active" : ""}`}
                onClick={() => setResultFilter("all")}
              >
                All ({results.length})
              </button>
              <button
                type="button"
                className={`glide-btn ${resultFilter === "eligible" ? "active" : ""}`}
                onClick={() => setResultFilter("eligible")}
              >
                Matched ({results.filter((r) => r.status === "likely_eligible").length})
              </button>
              <button
                type="button"
                className={`glide-btn ${resultFilter === "differences" ? "active" : ""}`}
                onClick={() => setResultFilter("differences")}
              >
                Differences ({results.filter((r) => r.status !== "likely_eligible").length})
              </button>
            </div>

            <div style={{ display: "grid", gap: "0.75rem" }}>
              {filteredResults.map((ev) => {
                const isOpen = expandedId === ev.scheme_id;
                const diffRows = ev.evidence.filter((i) => i.outcome === "failed" || i.outcome === "missing" || i.outcome === "not_verified");
                const shownRows = ev.status === "likely_eligible" ? ev.evidence : diffRows;
                return (
                  <div
                    key={ev.scheme_id}
                    className={`ws-scheme-card ${ev.status === "likely_eligible" ? "eligible" : ""}`}
                  >
                    <button
                      type="button"
                      className="ws-scheme-head"
                      onClick={() => setExpandedId(isOpen ? null : ev.scheme_id)}
                    >
                      <div style={{ minWidth: 0 }}>
                        <span className={`status-chip ${ev.status}`}>
                          {t.statusLabels[ev.status]}
                        </span>
                        <div style={{ fontWeight: 600, fontSize: "1.05rem" }}>{ev.scheme_name}</div>
                        <div className="muted-text" style={{ fontSize: "0.84rem", marginTop: "0.2rem" }}>
                          {ev.status === "likely_eligible"
                            ? ev.reason
                            : diffRows.length > 0
                              ? `Key difference: ${diffRows[0].label}`
                              : ev.reason}
                        </div>
                      </div>
                      <CrossfadeIcon
                        active={isOpen}
                        size={20}
                        first={<ChevronDown size={18} />}
                        second={<ChevronUp size={18} />}
                      />
                    </button>

                    <div className={`accordion-body ${isOpen ? "open" : ""}`}>
                      <div className="accordion-inner">
                        <div style={{ padding: "0 1.2rem 1.2rem", display: "grid", gap: "0.6rem" }}>
                          <div style={{ display: "grid", gap: "0.45rem" }}>
                            {shownRows.map((row) => (
                              <div
                                key={row.rule_id}
                                className={`ws-diff-row ${row.outcome !== "passed" ? "diff-alert" : ""}`}
                              >
                                <span>{row.label}</span>
                                <span className={`diff-tag ${row.outcome === "passed" ? "quiet" : "alert"}`}>
                                  {t.outcomeLabels[row.outcome]}
                                </span>
                              </div>
                            ))}
                          </div>

                          <div className="row-flex" style={{ paddingTop: "0.35rem" }}>
                            {ev.next_step_card && (
                              <PillButton
                                variant="dark"
                                arrow="right"
                                onClick={() => onOpenChecklist(ev.scheme_id)}
                              >
                                See papers & steps
                              </PillButton>
                            )}
                            {ev.source_url && (
                              <a className="inline-link-pill" href={ev.source_url} target="_blank" rel="noreferrer">
                                {t.officialPortal} <ArrowUpRightIcon size={12} />
                              </a>
                            )}
                            {ev.result_message_id && (
                              <button
                                type="button"
                                className="inline-link-pill"
                                onClick={() => onReplay(ev.result_message_id!)}
                              >
                                <Volume2 size={13} /> {t.replayAudio}
                              </button>
                            )}
                          </div>
                          <div className="muted-text" style={{ fontSize: "0.75rem" }}>
                            {t.verifiedOn}: {ev.verified_at ?? "—"}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="row-flex no-print" style={{ marginTop: "1.25rem" }}>
              <PillButton variant="outline" onClick={onClearWithUndo}>
                Clear answers & start again
              </PillButton>
            </div>
          </div>
        )}

        {/* PAPERS CHECKLIST */}
        {mode === "checklist" && selectedCard && (
          <div>
            <span className="eyebrow" style={{ marginBottom: "0.6rem" }}>
              <span className="dot" /> {t.nextStepEyebrow}
            </span>
            <h2 className="ws-title">{selectedCard.scheme_name}</h2>
            <p className="ws-hint">{selectedCard.apply_location}</p>

            <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.6rem" }}>
              {t.docChecklistTitle} ({selectedCard.documents.filter((d) => checkedDocs[d.id]).length}/{selectedCard.documents.length})
            </h3>
            <div style={{ display: "grid", gap: "0.5rem", marginBottom: "1.25rem" }}>
              {selectedCard.documents.map((doc) => {
                const isOn = Boolean(checkedDocs[doc.id]);
                return (
                  <button
                    key={doc.id}
                    type="button"
                    className={`doc-item ${isOn ? "checked" : ""}`}
                    onClick={() => toggleDoc(doc.id)}
                  >
                    <span className="doc-box">{isOn && <Check size={14} strokeWidth={3} />}</span>
                    <span>
                      <strong style={{ fontSize: "0.92rem", fontWeight: 600 }}>
                        {doc.label}
                        {!doc.required && <span className="optional-tag">Optional</span>}
                      </strong>
                      {doc.note && (
                        <span className="muted-text" style={{ display: "block", fontSize: "0.8rem", marginTop: "0.15rem" }}>
                          {doc.note}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.6rem" }}>
              {t.stepsTitle}
            </h3>
            <div style={{ display: "grid", gap: "0.5rem", marginBottom: "1.25rem" }}>
              {selectedCard.steps.map((s) => (
                <div key={s.step_number} className="ws-diff-row">
                  <span>
                    <strong>0{s.step_number}.</strong> {s.instruction}
                  </span>
                </div>
              ))}
            </div>

            <div className="row-flex no-print">
              <PillButton variant="dark" onClick={() => window.print()}>
                <Printer size={16} /> Print papers checklist
              </PillButton>
              <PillButton variant="outline" onClick={onBackToResults}>
                <ArrowRightIcon size={15} className="rot180" /> Back to results
              </PillButton>
              <a className="inline-link-pill" href={selectedCard.application_url} target="_blank" rel="noreferrer">
                {t.officialPortal} <ArrowUpRightIcon size={12} />
              </a>
            </div>
          </div>
        )}

        {/* HOSPITAL VISIT CHECKLIST (accessible from Hospitals card & Menu, NOT header) */}
        {mode === "hospital_guide" && (
          <div>
            <span className="eyebrow" style={{ marginBottom: "0.6rem" }}>
              <span className="dot" /> {t.hospitalEyebrow}
            </span>
            <h2 className="ws-title">{t.hospitalTitle}</h2>
            <p className="muted-text" style={{ fontSize: "0.94rem", marginBottom: "1rem" }}>
              {t.hospitalSub}
            </p>
            <div className="ws-hint">
              {HOSPITAL_DEMO_STEPS.filter((s) => !checkedHospital[s.id]).length === 0
                ? t.hospitalAllDone
                : `${HOSPITAL_DEMO_STEPS.filter((s) => !checkedHospital[s.id]).length} ${t.hospitalReminder} (${HOSPITAL_DEMO_STEPS.filter((s) => checkedHospital[s.id]).length}/${HOSPITAL_DEMO_STEPS.length})`}
            </div>
            <div className="ws-progress-track" aria-hidden="true">
              <div
                className="ws-progress-fill"
                style={{
                  width: `${Math.round(
                    (HOSPITAL_DEMO_STEPS.filter((s) => checkedHospital[s.id]).length /
                      HOSPITAL_DEMO_STEPS.length) *
                      100,
                  )}%`,
                }}
              />
            </div>
            <div style={{ display: "grid", gap: "0.55rem", marginBottom: "1.25rem" }}>
              {HOSPITAL_DEMO_STEPS.map((s) => {
                const isOn = Boolean(checkedHospital[s.id]);
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={`doc-item ${isOn ? "checked" : ""}`}
                    onClick={() => toggleHospital(s.id)}
                  >
                    <span className="doc-box">{isOn && <Check size={14} strokeWidth={3} />}</span>
                    <span>
                      <strong style={{ fontSize: "0.92rem", fontWeight: 600 }}>{s.label[language]}</strong>
                      <span className="muted-text" style={{ display: "block", fontSize: "0.8rem" }}>
                        {s.desk[language]}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="row-flex no-print">
              <PillButton variant="dark" onClick={() => window.print()}>
                <Printer size={16} /> Print hospital checklist
              </PillButton>
              <PillButton variant="outline" onClick={onClose}>
                Done for now
              </PillButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
