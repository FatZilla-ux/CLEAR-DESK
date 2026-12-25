import { useState } from "react";
import { ArrowLeft, BellRing, Check, CheckCircle2 } from "lucide-react";
import { HOSPITAL_DEMO_STEPS } from "../hospitalDemo";
import type { Language } from "../types";
import type { UiStrings } from "../i18n";

interface HospitalDemoScreenProps {
  t: UiStrings;
  language: Language;
  onBack: () => void;
}

export function HospitalDemoScreen({ t, language, onBack }: HospitalDemoScreenProps) {
  const [done, setDone] = useState<Record<string, boolean>>({});
  const total = HOSPITAL_DEMO_STEPS.length;
  const completedCount = HOSPITAL_DEMO_STEPS.filter((s) => done[s.id]).length;
  const remaining = total - completedCount;
  const pct = Math.round((completedCount / total) * 100);

  return (
    <section className="glass-stage">
      <span className="eyebrow-sticker lilac">{t.hospitalEyebrow}</span>
      <h1 className="display-title" style={{ fontSize: "clamp(1.5rem, 4.6vw, 2.05rem)" }}>
        {t.hospitalTitle}
      </h1>
      <p className="lead-copy" style={{ marginBottom: "14px" }}>
        {t.hospitalSub}
      </p>

      <div
        className={`state-banner ${remaining === 0 ? "info" : "warn"}`}
        style={{
          marginBottom: "14px",
          background: remaining === 0 ? "var(--status-eligible)" : "var(--status-needs-info)",
        }}
      >
        {remaining === 0 ? (
          <CheckCircle2 size={20} strokeWidth={2.7} style={{ flexShrink: 0 }} />
        ) : (
          <BellRing size={20} strokeWidth={2.7} style={{ flexShrink: 0 }} />
        )}
        <span>
          {remaining === 0
            ? t.hospitalAllDone
            : `${remaining} ${t.hospitalReminder} (${completedCount}/${total})`}
        </span>
      </div>

      <div className="checklist-progress">
        <div className="checklist-fill" style={{ width: `${pct}%` }} />
      </div>

      <div className="card-stack" style={{ gap: "10px" }}>
        {HOSPITAL_DEMO_STEPS.map((step) => {
          const isChecked = Boolean(done[step.id]);
          return (
            <button
              key={step.id}
              type="button"
              className={`check-item ${isChecked ? "checked" : ""}`}
              onClick={() => setDone((prev) => ({ ...prev, [step.id]: !prev[step.id] }))}
            >
              <span className="check-box" aria-hidden="true">
                {isChecked && <Check size={18} strokeWidth={3.2} />}
              </span>
              <span>
                <strong style={{ display: "block", fontSize: "0.98rem" }}>
                  {step.label[language]}
                </strong>
                <span style={{ display: "block", fontSize: "0.84rem", color: "var(--ink-soft)", marginTop: "3px" }}>
                  {step.desk[language]}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="row-actions" style={{ marginTop: "20px" }}>
        <button type="button" className="btn-secondary" onClick={onBack}>
          <ArrowLeft size={18} strokeWidth={2.6} />
          {t.back}
        </button>
      </div>
    </section>
  );
}
