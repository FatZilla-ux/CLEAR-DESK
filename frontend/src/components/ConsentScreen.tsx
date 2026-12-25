import { ArrowLeft, Lock, Mic, ShieldCheck, Volume2 } from "lucide-react";
import type { UiStrings } from "../i18n";

interface ConsentScreenProps {
  t: UiStrings;
  packTitle: string;
  loading: boolean;
  spokenPreview: string | null;
  error: string | null;
  onReplay: () => void;
  onAccept: () => void;
  onBack: () => void;
}

export function ConsentScreen({
  t,
  packTitle,
  loading,
  spokenPreview,
  error,
  onReplay,
  onAccept,
  onBack,
}: ConsentScreenProps) {
  return (
    <section className="glass-stage">
      <span className="eyebrow-sticker peri">{t.consentEyebrow}</span>
      <h1 className="display-title">{t.consentTitle}</h1>
      <p className="lead-copy" style={{ fontWeight: 700 }}>
        {packTitle}
      </p>

      <div className="privacy-list">
        <div className="privacy-item">
          <span className="privacy-icon peri">
            <Mic size={18} strokeWidth={2.6} />
          </span>
          <span>{t.consentPoint1}</span>
        </div>
        <div className="privacy-item">
          <span className="privacy-icon peach">
            <Lock size={18} strokeWidth={2.6} />
          </span>
          <span>{t.consentPoint2}</span>
        </div>
        <div className="privacy-item">
          <span className="privacy-icon">
            <ShieldCheck size={18} strokeWidth={2.6} />
          </span>
          <span>{t.consentPoint3}</span>
        </div>
      </div>

      {spokenPreview && (
        <div className="state-banner info" style={{ marginBottom: "14px", flexDirection: "column" }}>
          <strong style={{ fontSize: "0.82rem" }}>{t.speakMockNotice}</strong>
          <span>{spokenPreview}</span>
        </div>
      )}

      {error && (
        <div className="state-banner error" style={{ marginBottom: "14px" }}>
          <span>{error}</span>
        </div>
      )}

      <div style={{ display: "grid", gap: "12px" }}>
        <button type="button" className="btn-primary mint" onClick={onAccept} disabled={loading}>
          <ShieldCheck size={20} strokeWidth={2.7} />
          {loading ? t.processing : t.agreeStart}
        </button>

        <div className="row-actions" style={{ marginTop: 0 }}>
          <button type="button" className="btn-secondary" onClick={onReplay}>
            <Volume2 size={18} strokeWidth={2.6} />
            {t.replayAudio}
          </button>
          <button type="button" className="btn-secondary" onClick={onBack}>
            <ArrowLeft size={18} strokeWidth={2.6} />
            {t.back}
          </button>
        </div>
      </div>
    </section>
  );
}
