import { useEffect, useRef, useState } from "react";
import { ArrowUpRightIcon, CloseXIcon, LogoMark } from "./Icons";
import { Mic } from "lucide-react";
import { PillButton } from "./PillButton";
import { VoiceWave } from "./VoiceWave";
import type { AskResponse } from "../types";
import type { UiStrings } from "../i18n";

interface ChatTurn {
  id: string;
  question: string;
  reply: string;
  sources: string[];
}

interface AssistantDrawerProps {
  t: UiStrings;
  open: boolean;
  onClose: () => void;
  onAskText: (question: string) => Promise<AskResponse>;
  onAskVoice: (blob: Blob, filename: string) => Promise<AskResponse>;
}

export function AssistantDrawer({
  t,
  open,
  onClose,
  onAskText,
  onAskVoice,
}: AssistantDrawerProps) {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (!open) return;
    window.setTimeout(() => inputRef.current?.focus(), 140);
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  if (!open) return null;

  async function sendQuestion(text: string) {
    const clean = text.trim();
    if (!clean || loading) return;
    setLoading(true);
    setError(null);
    setDraft("");
    try {
      const res = await onAskText(clean);
      setTurns((prev) => [
        ...prev,
        { id: `${Date.now()}`, question: res.question_text, reply: res.reply, sources: res.sources },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.didNotUnderstand);
    } finally {
      setLoading(false);
    }
  }

  async function startVoiceAsk() {
    if (loading || listening) return;
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError(t.micFallback);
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
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        stream.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
        if (blob.size === 0) return;
        setLoading(true);
        try {
          const res = await onAskVoice(blob, "ask.webm");
          setTurns((prev) => [
            ...prev,
            { id: `${Date.now()}`, question: res.question_text, reply: res.reply, sources: res.sources },
          ]);
        } catch (err) {
          setError(err instanceof Error ? err.message : t.didNotUnderstand);
        } finally {
          setLoading(false);
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setListening(true);
    } catch {
      setError(t.micFallback);
    }
  }

  function stopVoiceAsk() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setListening(false);
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t.assistantTitle}
      onClick={onClose}
    >
      <div
        className="workspace-panel"
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "36rem" }}
      >
        <button type="button" className="close-circle" onClick={onClose} aria-label={t.close}>
          <CloseXIcon size={15} />
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.4rem" }}>
          <span style={{ color: "var(--accent)" }}>
            <LogoMark size={20} />
          </span>
          <span className="eyebrow">{t.assistantTitle}</span>
        </div>
        <h2 className="ws-title" style={{ marginBottom: "0.35rem" }}>
          {t.assistantSub}
        </h2>

        <span className="format-hint">
          Format: short question in Bengali, Hindi, or English (no Aadhaar needed)
        </span>

        <div className="row-flex" style={{ marginBottom: "0.75rem" }}>
          {t.assistantQuickPrompts.map((p) => (
            <button
              key={p}
              type="button"
              className="inline-link-pill"
              disabled={loading}
              onClick={() => sendQuestion(p)}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="chat-scroll" data-lenis-prevent>
          {turns.length === 0 && !loading && (
            <div className="ws-hint" style={{ marginBottom: 0 }}>
              {t.assistantEmpty}
            </div>
          )}

          {turns.map((turn) => (
            <div key={turn.id} style={{ display: "grid", gap: "0.45rem" }}>
              <div className="chat-bubble user">{turn.question}</div>
              <div className="chat-bubble bot">
                <div>{turn.reply}</div>
                {turn.sources.length > 0 && (
                  <div className="row-flex" style={{ marginTop: "0.5rem" }}>
                    {turn.sources.slice(0, 3).map((url) => (
                      <a key={url} className="inline-link-pill" href={url} target="_blank" rel="noreferrer">
                        {url.replace("https://", "").replace(/\/$/, "")}
                        <ArrowUpRightIcon size={12} />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="skeleton-stack">
              <div className="skel-line" style={{ width: "86%" }} />
              <div className="skel-line" style={{ width: "62%" }} />
            </div>
          )}
          {error && <div className="error-note">{error}</div>}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion(draft);
          }}
          style={{ display: "grid", gap: "0.65rem", marginTop: "0.85rem" }}
        >
          <div className="ws-input-row" style={{ marginBottom: 0 }}>
            <input
              ref={inputRef}
              className="ws-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t.assistantPlaceholder}
              disabled={loading}
            />
            <button
              type="button"
              className="ws-unit"
              aria-label={t.assistantHoldMic}
              style={{
                background: listening ? "var(--accent)" : "var(--ink)",
                cursor: "pointer",
              }}
              onPointerDown={startVoiceAsk}
              onPointerUp={stopVoiceAsk}
              onPointerLeave={() => listening && stopVoiceAsk()}
              onPointerCancel={() => listening && stopVoiceAsk()}
            >
              {listening ? <VoiceWave active tone="light" bars={3} /> : <Mic size={17} />}
            </button>
          </div>
          <PillButton
            type="submit"
            variant="dark"
            arrow="up-right"
            loading={loading}
            loadingText="Finding answer…"
            disabled={!draft.trim()}
            fullWidth
          >
            Send question to Helper
          </PillButton>
        </form>
      </div>
    </div>
  );
}
