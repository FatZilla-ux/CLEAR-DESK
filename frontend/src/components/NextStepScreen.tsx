import { useState } from "react";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  MapPin,
  Printer,
  RotateCcw,
  Trash2,
  Volume2,
} from "lucide-react";
import type { NextStepCard } from "../types";
import type { UiStrings } from "../i18n";

interface NextStepScreenProps {
  t: UiStrings;
  card: NextStepCard;
  spokenPreview: string | null;
  onReplay: (messageId: string) => void;
  onBackToEvidence: () => void;
  onStartOver: () => void;
  onDeleteSession: () => void;
}

export function NextStepScreen({
  t,
  card,
  spokenPreview,
  onReplay,
  onBackToEvidence,
  onStartOver,
  onDeleteSession,
}: NextStepScreenProps) {
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const totalDocs = card.documents.length;
  const doneDocs = card.documents.filter((d) => checkedIds[d.id]).length;
  const pct = totalDocs > 0 ? Math.round((doneDocs / totalDocs) * 100) : 0;

  function toggleDoc(id: string) {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <section className="glass-stage">
      <span className="eyebrow-sticker mint">{t.nextStepEyebrow}</span>
      <h1 className="display-title" style={{ fontSize: "clamp(1.45rem, 4.6vw, 2rem)" }}>
        {t.nextStepTitle}
      </h1>
      <p className="lead-copy" style={{ fontWeight: 700, marginBottom: "14px" }}>
        {card.scheme_name}
      </p>

      {spokenPreview && (
        <div className="state-banner info" style={{ marginBottom: "14px", flexDirection: "column" }}>
          <strong style={{ fontSize: "0.82rem" }}>{t.speakMockNotice}</strong>
          <span>{spokenPreview}</span>
        </div>
      )}

      <div className="source-panel">
        <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", fontWeight: 700 }}>
          <MapPin size={20} strokeWidth={2.6} style={{ flexShrink: 0, marginTop: "2px" }} />
          <div>
            <div style={{ fontSize: "0.8rem", textTransform: "uppercase", color: "var(--ink-muted)" }}>
              {t.whereToApply}
            </div>
            <div>{card.apply_location}</div>
          </div>
        </div>
        <div className="source-links">
          <a
            className="source-link"
            style={{ background: "var(--pantone-butter)" }}
            href={card.application_url}
            target="_blank"
            rel="noreferrer"
          >
            {t.officialPortal}
            <ExternalLink size={13} strokeWidth={2.6} />
          </a>
        </div>
      </div>

      {/* P1 Interactive Document Checklist */}
      <div style={{ marginTop: "18px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.18rem", fontWeight: 800, margin: 0 }}>
            {t.docChecklistTitle}
          </h2>
          <span className="mini-pill" style={{ background: doneDocs === totalDocs ? "var(--status-eligible)" : "var(--pantone-butter)" }}>
            {doneDocs}/{totalDocs} {t.docsReady}
          </span>
        </div>

        <div className="checklist-progress" aria-label="Document readiness">
          <div className="checklist-fill" style={{ width: `${pct}%` }} />
        </div>

        <div className="card-stack" style={{ gap: "10px" }}>
          {card.documents.map((doc) => {
            const isChecked = Boolean(checkedIds[doc.id]);
            return (
              <button
                key={doc.id}
                type="button"
                className={`check-item ${isChecked ? "checked" : ""}`}
                onClick={() => toggleDoc(doc.id)}
              >
                <span className="check-box" aria-hidden="true">
                  {isChecked && <Check size={18} strokeWidth={3.2} />}
                </span>
                <span>
                  <strong style={{ display: "block", fontSize: "0.96rem" }}>{doc.label}</strong>
                  {doc.note && (
                    <span style={{ display: "block", fontSize: "0.82rem", color: "var(--ink-soft)", marginTop: "3px" }}>
                      {doc.note}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Numbered Steps */}
      <div style={{ marginTop: "20px" }}>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.18rem", fontWeight: 800, margin: "0 0 10px" }}>
          {t.stepsTitle}
        </h2>
        <div className="card-stack" style={{ gap: "10px" }}>
          {card.steps.map((s) => (
            <div key={s.step_number} className="step-card">
              <span className="step-num">{s.step_number}</span>
              <span style={{ fontWeight: 600, fontSize: "0.96rem" }}>{s.instruction}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="row-actions" style={{ marginTop: "20px" }}>
        {card.replay_message_id && (
          <button
            type="button"
            className="btn-primary peri"
            onClick={() => onReplay(card.replay_message_id!)}
          >
            <Volume2 size={18} strokeWidth={2.6} />
            {t.replayAudio}
          </button>
        )}
        <button
          type="button"
          className="btn-primary mint"
          onClick={() => window.print()}
        >
          <Printer size={18} strokeWidth={2.6} />
          {t.printSlip}
        </button>
      </div>

      <div className="row-actions">
        <button type="button" className="btn-secondary" onClick={onBackToEvidence}>
          <ArrowLeft size={17} strokeWidth={2.6} />
          {t.backToEvidence}
        </button>
        <button type="button" className="btn-secondary" onClick={onStartOver}>
          <RotateCcw size={17} strokeWidth={2.6} />
          {t.startOver}
        </button>
      </div>

      <div style={{ marginTop: "12px", textAlign: "center" }}>
        <button type="button" className="btn-ghost" onClick={onDeleteSession}>
          <Trash2 size={14} strokeWidth={2.5} />
          {t.deleteData}
        </button>
      </div>
    </section>
  );
}
