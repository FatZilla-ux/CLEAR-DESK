import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Mic,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import type { PendingConfirmation, QuestionView } from "../types";
import type { UiStrings } from "../i18n";

interface QuestionScreenProps {
  t: UiStrings;
  step: number;
  question: QuestionView;
  pending: PendingConfirmation | null;
  spokenPreview: string | null;
  loading: boolean;
  error: string | null;
  isMockMode: boolean;
  onSubmitValue: (value: unknown, source?: "tap" | "text") => void;
  onConfirmPending: (overrideValue?: unknown) => void;
  onCancelPending: () => void;
  onSubmitVoice: (blob: Blob, filename: string) => void;
  onReplay: (messageId: string) => void;
  onGoBackStep: () => void;
  onDeleteSession: () => void;
}

export function QuestionScreen({
  t,
  step,
  question,
  pending,
  spokenPreview,
  loading,
  error,
  isMockMode,
  onSubmitValue,
  onConfirmPending,
  onCancelPending,
  onSubmitVoice,
  onReplay,
  onGoBackStep,
  onDeleteSession,
}: QuestionScreenProps) {
  const [textInput, setTextInput] = useState("");
  const [editValue, setEditValue] = useState("");
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [autoRead, setAutoRead] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setTextInput("");
    setMicNote(null);
    if (autoRead && question.message_id) {
      onReplay(question.message_id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id, autoRead]);

  useEffect(() => {
    if (pending) {
      setEditValue(
        pending.proposed_value === null || pending.proposed_value === undefined
          ? ""
          : String(pending.proposed_value),
      );
    }
  }, [pending]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  async function startRecording() {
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
        if (blob.size > 0) {
          onSubmitVoice(blob, "voice.webm");
        } else {
          setMicNote(t.didNotUnderstand);
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setListening(true);
      setElapsedSec(0);
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => {
          if (prev + 1 >= 30) {
            stopRecording();
            return 30;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setMicNote(t.micFallback);
    }
  }

  function stopRecording() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setListening(false);
  }

  function handleNumericSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = textInput.trim();
    if (!trimmed) return;
    if (question.answer_type === "integer" || question.answer_type === "number") {
      const parsed = Number(trimmed);
      if (Number.isNaN(parsed)) return;
      onSubmitValue(parsed, "text");
    } else {
      onSubmitValue(trimmed, "text");
    }
  }

  function handleConfirmClick() {
    const trimmed = editValue.trim();
    if (question.answer_type === "integer" || question.answer_type === "number") {
      if (trimmed === "") {
        onConfirmPending(undefined);
        return;
      }
      const parsed = Number(trimmed);
      if (!Number.isNaN(parsed)) {
        onConfirmPending(parsed);
        return;
      }
    }
    if (question.answer_type === "boolean") {
      if (trimmed.toLowerCase() === "true" || trimmed.toLowerCase() === "yes") {
        onConfirmPending(true);
        return;
      }
      if (trimmed.toLowerCase() === "false" || trimmed.toLowerCase() === "no") {
        onConfirmPending(false);
        return;
      }
      onConfirmPending(undefined);
      return;
    }
    onConfirmPending(trimmed !== "" ? trimmed : undefined);
  }

  function triggerMockVoice() {
    const wavHeader = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x41, 0x56, 0x45,
    ]);
    onSubmitVoice(new Blob([wavHeader], { type: "audio/wav" }), "mock-sample.wav");
  }

  return (
    <section className="glass-stage">
      <div className="question-meta">
        <span className="eyebrow-sticker peach" style={{ marginBottom: 0 }}>
          {t.stepLabel} {step + 1}
        </span>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {step > 0 && (
            <button type="button" className="btn-ghost" onClick={onGoBackStep} disabled={loading}>
              <ArrowLeft size={15} strokeWidth={2.6} />
              {t.changePrevious}
            </button>
          )}
          {question.message_id && (
            <>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => onReplay(question.message_id!)}
              >
                <Volume2 size={15} strokeWidth={2.6} />
                {t.replayAudio}
              </button>
              <button
                type="button"
                className={`btn-ghost ${autoRead ? "active-toggle" : ""}`}
                onClick={() => setAutoRead((v) => !v)}
              >
                <span>{autoRead ? t.autoReadOn : t.autoReadOff}</span>
              </button>
            </>
          )}
          <button type="button" className="btn-ghost" onClick={onDeleteSession}>
            <Trash2 size={15} strokeWidth={2.5} />
            {t.deleteData}
          </button>
        </div>
      </div>

      <h1 className="question-text">{question.prompt}</h1>

      {(question.help_text || question.requires_confirmation) && (
        <div className="help-bubble">
          {question.help_text}
          {question.requires_confirmation && (
            <div style={{ marginTop: question.help_text ? "6px" : 0, opacity: 0.9 }}>
              • {t.confirmRequiredHint}
            </div>
          )}
        </div>
      )}

      {spokenPreview && (
        <div className="state-banner info" style={{ marginBottom: "14px", flexDirection: "column" }}>
          <strong style={{ fontSize: "0.82rem" }}>{t.speakMockNotice}</strong>
          <span>{spokenPreview}</span>
        </div>
      )}

      {error && (
        <div className="state-banner error" style={{ marginBottom: "14px" }}>
          <AlertCircle size={20} strokeWidth={2.6} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      {micNote && (
        <div className="state-banner warn" style={{ marginBottom: "14px" }}>
          <AlertCircle size={20} strokeWidth={2.6} style={{ flexShrink: 0 }} />
          <span>{micNote}</span>
        </div>
      )}

      {loading && (
        <div className="state-banner info" style={{ marginBottom: "14px" }}>
          <RefreshCw size={20} className="spin" strokeWidth={2.6} />
          <span>{t.processing}</span>
        </div>
      )}

      {/* Pending confirmation sheet */}
      {pending ? (
        <div className="confirm-card">
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 800 }}>
            <Sparkles size={18} strokeWidth={2.6} />
            {t.confirmHeading}
          </div>
          {pending.transcript && <div className="transcript-box">“{pending.transcript}”</div>}

          <label style={{ display: "block", fontSize: "0.88rem", fontWeight: 700, marginBottom: "6px" }}>
            {t.confirmEditLabel}
          </label>

          {question.answer_type === "boolean" ? (
            <div className="choice-grid two-col" style={{ marginBottom: "10px" }}>
              <button
                type="button"
                className="choice-btn yes"
                disabled={loading}
                onClick={() => onConfirmPending(true)}
              >
                <Check size={20} strokeWidth={2.8} />
                {t.yes}
              </button>
              <button
                type="button"
                className="choice-btn no"
                disabled={loading}
                onClick={() => onConfirmPending(false)}
              >
                <X size={20} strokeWidth={2.8} />
                {t.no}
              </button>
            </div>
          ) : question.answer_type === "choice" ? (
            <div className="choice-grid" style={{ marginBottom: "10px" }}>
              {question.choices.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  className="choice-btn"
                  disabled={loading}
                  onClick={() => onConfirmPending(c.value)}
                >
                  {c.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="number-row">
              <input
                className="input-box"
                type="number"
                step={question.answer_type === "integer" ? "1" : "0.01"}
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                placeholder={question.unit ? `(${question.unit})` : ""}
              />
              {question.unit && <span className="unit-tag">{question.unit}</span>}
            </div>
          )}

          <div className="row-actions" style={{ marginTop: "10px" }}>
            {question.answer_type !== "boolean" && question.answer_type !== "choice" && (
              <button
                type="button"
                className="btn-primary mint"
                disabled={loading || editValue.trim() === ""}
                onClick={handleConfirmClick}
              >
                <Check size={19} strokeWidth={2.8} />
                {t.confirmYes}
              </button>
            )}
            <button type="button" className="btn-secondary" onClick={onCancelPending} disabled={loading}>
              {t.confirmCancel}
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Answer inputs */}
          {question.answer_type === "boolean" && (
            <div className="choice-grid two-col">
              <button
                type="button"
                className="choice-btn yes"
                disabled={loading}
                onClick={() => onSubmitValue(true, "tap")}
              >
                <Check size={22} strokeWidth={2.8} />
                {t.yes}
              </button>
              <button
                type="button"
                className="choice-btn no"
                disabled={loading}
                onClick={() => onSubmitValue(false, "tap")}
              >
                <X size={22} strokeWidth={2.8} />
                {t.no}
              </button>
            </div>
          )}

          {question.answer_type === "choice" && (
            <div className="choice-grid">
              {question.choices.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  className="choice-btn"
                  disabled={loading}
                  onClick={() => onSubmitValue(c.value, "tap")}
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
            <form onSubmit={handleNumericSubmit}>
              <div className="number-row">
                <input
                  className="input-box"
                  type={
                    question.answer_type === "number" || question.answer_type === "integer"
                      ? "number"
                      : question.answer_type === "date"
                        ? "date"
                        : "text"
                  }
                  step={question.answer_type === "integer" ? "1" : "any"}
                  min={question.min_value ?? undefined}
                  max={question.max_value ?? undefined}
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder={question.unit ? `0 ${question.unit}` : "..."}
                  disabled={loading}
                />
                {question.unit && <span className="unit-tag">{question.unit}</span>}
              </div>
              <button
                type="submit"
                className="btn-primary"
                disabled={loading || textInput.trim() === ""}
              >
                <Send size={18} strokeWidth={2.6} />
                {t.submit}
              </button>
            </form>
          )}
        </>
      )}

      {/* Fluid Glass Hold-to-Talk Voice Dock */}
      <div className="voice-dock">
        <button
          type="button"
          className={`hold-mic-btn ${listening ? "listening" : ""}`}
          disabled={loading}
          onPointerDown={startRecording}
          onPointerUp={stopRecording}
          onPointerLeave={() => listening && stopRecording()}
          onPointerCancel={() => listening && stopRecording()}
          onKeyDown={(e) => {
            if (e.key === " " && !listening) startRecording();
          }}
          onKeyUp={(e) => {
            if (e.key === " " && listening) stopRecording();
          }}
        >
          {listening ? (
            <>
              <span className="wave-bars" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
              </span>
              <span>
                {t.listening} ({elapsedSec}s)
              </span>
            </>
          ) : (
            <>
              <Mic size={22} strokeWidth={2.7} />
              <span>{t.holdToTalk}</span>
            </>
          )}
        </button>

        {isMockMode && (
          <button
            type="button"
            className="btn-ghost"
            onClick={triggerMockVoice}
            disabled={loading}
          >
            <Sparkles size={14} strokeWidth={2.6} />
            {t.trySampleVoice}
          </button>
        )}
      </div>
    </section>
  );
}
