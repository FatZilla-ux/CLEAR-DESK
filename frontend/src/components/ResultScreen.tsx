import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  HelpCircle,
  RotateCcw,
  ShieldAlert,
  Volume2,
  XCircle,
} from "lucide-react";
import type { EligibilityStatus, SchemeEvaluation } from "../types";
import type { UiStrings } from "../i18n";

interface ResultScreenProps {
  t: UiStrings;
  evaluations: SchemeEvaluation[];
  spokenPreview: string | null;
  onReplay: (messageId: string) => void;
  onOpenNextStep: (schemeId: string) => void;
  onStartOver: () => void;
}

const STATUS_ORDER: Record<EligibilityStatus, number> = {
  likely_eligible: 0,
  needs_information: 1,
  not_verified: 2,
  does_not_match: 3,
};

function StatusIcon({ status }: { status: EligibilityStatus }) {
  if (status === "likely_eligible") return <CheckCircle2 size={20} strokeWidth={2.7} />;
  if (status === "does_not_match") return <XCircle size={20} strokeWidth={2.7} />;
  if (status === "needs_information") return <HelpCircle size={20} strokeWidth={2.7} />;
  return <ShieldAlert size={20} strokeWidth={2.7} />;
}

function formatVal(val: unknown): string {
  if (val === null || val === undefined) return "—";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (typeof val === "number") return val.toLocaleString("en-IN");
  return String(val);
}

export function ResultScreen({
  t,
  evaluations,
  spokenPreview,
  onReplay,
  onOpenNextStep,
  onStartOver,
}: ResultScreenProps) {
  const sorted = useMemo(
    () => [...evaluations].sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]),
    [evaluations],
  );

  const [expandedId, setExpandedId] = useState<string | null>(sorted[0]?.scheme_id ?? null);

  const counts = useMemo(() => {
    const map: Record<EligibilityStatus, number> = {
      likely_eligible: 0,
      needs_information: 0,
      does_not_match: 0,
      not_verified: 0,
    };
    for (const ev of sorted) map[ev.status] += 1;
    return map;
  }, [sorted]);

  return (
    <section className="glass-stage">
      <span className="eyebrow-sticker lilac">{t.resultEyebrow}</span>
      <h1 className="display-title" style={{ fontSize: "clamp(1.5rem, 4.8vw, 2.05rem)" }}>
        {sorted.length} {t.allSchemesTitle}
      </h1>

      <div className="meta-row" style={{ marginBottom: "16px" }}>
        {counts.likely_eligible > 0 && (
          <span className="mini-pill" style={{ background: "var(--status-eligible)" }}>
            {counts.likely_eligible} {t.statusLabels.likely_eligible}
          </span>
        )}
        {counts.needs_information > 0 && (
          <span className="mini-pill" style={{ background: "var(--status-needs-info)" }}>
            {counts.needs_information} {t.statusLabels.needs_information}
          </span>
        )}
        {counts.does_not_match > 0 && (
          <span className="mini-pill" style={{ background: "var(--status-no-match)" }}>
            {counts.does_not_match} {t.statusLabels.does_not_match}
          </span>
        )}
        {counts.not_verified > 0 && (
          <span className="mini-pill" style={{ background: "var(--status-unverified)" }}>
            {counts.not_verified} {t.statusLabels.not_verified}
          </span>
        )}
      </div>

      {spokenPreview && (
        <div className="state-banner info" style={{ marginBottom: "14px", flexDirection: "column" }}>
          <strong style={{ fontSize: "0.82rem" }}>{t.speakMockNotice}</strong>
          <span>{spokenPreview}</span>
        </div>
      )}

      <div className="card-stack">
        {sorted.map((ev) => {
          const isOpen = expandedId === ev.scheme_id;
          return (
            <div key={ev.scheme_id} className={`scheme-result-card ${ev.status}`}>
              <button
                type="button"
                className="scheme-result-head"
                onClick={() => setExpandedId(isOpen ? null : ev.scheme_id)}
              >
                <div style={{ textAlign: "left" }}>
                  <span className={`status-stamp ${ev.status}`} style={{ fontSize: "0.82rem", padding: "5px 11px", marginBottom: "8px", boxShadow: "2.5px 2.5px 0 var(--ink)" }}>
                    <StatusIcon status={ev.status} />
                    {t.statusLabels[ev.status]}
                  </span>
                  <div style={{ fontFamily: "var(--font-display)", fontSize: "1.18rem", fontWeight: 800, lineHeight: 1.2 }}>
                    {ev.scheme_name}
                  </div>
                  <div style={{ fontSize: "0.88rem", color: "var(--ink-soft)", marginTop: "5px" }}>
                    {ev.reason}
                  </div>
                </div>
                <span className="lang-arrow" style={{ width: "36px", height: "36px" }}>
                  {isOpen ? <ChevronUp size={18} strokeWidth={2.8} /> : <ChevronDown size={18} strokeWidth={2.8} />}
                </span>
              </button>

              {isOpen && (
                <div className="scheme-result-body">
                  {ev.status === "not_verified" && (
                    <div className="state-banner warn" style={{ marginBottom: "12px" }}>
                      <AlertTriangle size={18} strokeWidth={2.6} style={{ flexShrink: 0 }} />
                      <span>{t.helpDeskBanner}</span>
                    </div>
                  )}

                  <div className="source-panel" style={{ margin: "0 0 12px" }}>
                    <div style={{ fontWeight: 800 }}>
                      {ev.department} · {ev.state}
                    </div>
                    <div style={{ fontSize: "0.82rem", color: "var(--ink-muted)", fontWeight: 600 }}>
                      {t.verifiedOn}: {ev.verified_at ?? "—"} · {t.versionLabel}: {ev.version}
                    </div>
                    {ev.verification_note && (
                      <div style={{ fontSize: "0.82rem", color: "var(--ink-soft)" }}>
                        {ev.verification_note}
                      </div>
                    )}
                    <div className="source-links">
                      {ev.source_url && (
                        <a className="source-link" href={ev.source_url} target="_blank" rel="noreferrer">
                          {t.officialSource}
                          <ExternalLink size={12} strokeWidth={2.6} />
                        </a>
                      )}
                      {ev.application_url && (
                        <a
                          className="source-link"
                          style={{ background: "var(--pantone-butter)" }}
                          href={ev.application_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {t.officialPortal}
                          <ExternalLink size={12} strokeWidth={2.6} />
                        </a>
                      )}
                    </div>
                  </div>

                  <div style={{ fontWeight: 800, fontSize: "0.94rem", marginBottom: "6px" }}>
                    {t.evidenceTitle}
                  </div>
                  <div className="evidence-list" style={{ marginTop: 0 }}>
                    {ev.evidence.map((item) => (
                      <div key={item.rule_id} className="evidence-row">
                        <div className="evidence-head">
                          <span>{item.label}</span>
                          <span className={`outcome-pill ${item.outcome}`}>
                            {t.outcomeLabels[item.outcome]}
                          </span>
                        </div>
                        {(item.expected !== undefined || item.actual !== undefined) && (
                          <div className="evidence-meta">
                            {t.expectedLabel}: {formatVal(item.expected)} · {t.actualLabel}:{" "}
                            {formatVal(item.actual)}
                          </div>
                        )}
                        {item.note && (
                          <div style={{ fontSize: "0.82rem", color: "var(--ink-soft)" }}>
                            {item.note}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="row-actions">
                    {ev.next_step_card && (
                      <button
                        type="button"
                        className="btn-primary mint"
                        onClick={() => onOpenNextStep(ev.scheme_id)}
                      >
                        {t.seeNextSteps}
                        <ArrowRight size={18} strokeWidth={2.7} />
                      </button>
                    )}
                    {ev.result_message_id && (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => onReplay(ev.result_message_id!)}
                      >
                        <Volume2 size={17} strokeWidth={2.6} />
                        {t.replayAudio}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="row-actions" style={{ marginTop: "20px" }}>
        <button type="button" className="btn-secondary" onClick={onStartOver}>
          <RotateCcw size={18} strokeWidth={2.6} />
          {t.startOver}
        </button>
      </div>
    </section>
  );
}
