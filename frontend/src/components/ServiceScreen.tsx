import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  GraduationCap,
  HeartPulse,
  Landmark,
  Mail,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  WifiOff,
} from "lucide-react";
import type { PackSummary } from "../types";
import type { UiStrings } from "../i18n";

interface ServiceScreenProps {
  t: UiStrings;
  packs: PackSummary[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onBack: () => void;
  onSelectPack: (pack: PackSummary) => void;
  onOpenHospitalDemo: () => void;
}

function SectorVisual({ packId }: { packId: string }) {
  if (packId === "india_bank") {
    return {
      icon: <Landmark size={26} strokeWidth={2.5} />,
      cls: "sector-bank",
      iconBg: "var(--pantone-aqua)",
    };
  }
  if (packId === "india_post") {
    return {
      icon: <Mail size={26} strokeWidth={2.5} />,
      cls: "sector-post",
      iconBg: "var(--pantone-peach)",
    };
  }
  if (packId === "wb_hospital") {
    return {
      icon: <HeartPulse size={26} strokeWidth={2.5} />,
      cls: "sector-hospital",
      iconBg: "var(--pantone-lilac)",
    };
  }
  return {
    icon: <GraduationCap size={26} strokeWidth={2.5} />,
    cls: "sector-student",
    iconBg: "var(--pantone-mint)",
  };
}

export function ServiceScreen({
  t,
  packs,
  loading,
  error,
  onRetry,
  onBack,
  onSelectPack,
  onOpenHospitalDemo,
}: ServiceScreenProps) {
  const ordered = [...packs].sort((a, b) => {
    const order = ["india_bank", "india_post", "wb_hospital", "wb_students"];
    return order.indexOf(a.pack_id) - order.indexOf(b.pack_id);
  });

  return (
    <section className="glass-stage">
      <span className="eyebrow-sticker mint">{t.serviceEyebrow}</span>
      <h1 className="display-title">{t.serviceTitle}</h1>
      <p className="lead-copy">{t.serviceSub}</p>

      {error && (
        <div className="state-banner error" style={{ marginBottom: "16px", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <WifiOff size={22} strokeWidth={2.5} />
            <strong>{t.offlineTitle}</strong>
          </div>
          <span>{t.offlineBody}</span>
          <button type="button" className="btn-secondary" style={{ width: "100%" }} onClick={onRetry}>
            <RefreshCw size={18} strokeWidth={2.6} />
            {t.retry}
          </button>
        </div>
      )}

      {loading && (
        <div className="state-banner info" style={{ marginBottom: "16px" }}>
          <RefreshCw size={20} className="spin" strokeWidth={2.6} />
          <span>{t.processing}</span>
        </div>
      )}

      <div className="sector-grid">
        {ordered.map((pack) => {
          const visual = SectorVisual({ packId: pack.pack_id });
          return (
            <button
              key={pack.pack_id}
              type="button"
              className={`service-card ${visual.cls}`}
              onClick={() => onSelectPack(pack)}
            >
              <div className="service-head">
                <div className="service-icon-box" style={{ background: visual.iconBg }}>
                  {visual.icon}
                </div>
                <ArrowRight size={20} strokeWidth={2.6} style={{ flexShrink: 0, marginTop: "6px" }} />
              </div>

              <div className="sector-title">{pack.title}</div>
              <div className="sector-desc">{pack.description}</div>

              <div className="meta-row">
                <span className="mini-pill">
                  <ShieldCheck size={13} strokeWidth={2.5} />
                  {pack.scheme_count} {t.verifiedSchemes}
                </span>
                <span className="mini-pill">
                  <CalendarCheck size={13} strokeWidth={2.5} />
                  {pack.state}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="service-card"
        style={{ marginTop: "14px" }}
        onClick={onOpenHospitalDemo}
      >
        <div className="service-head" style={{ alignItems: "center" }}>
          <div style={{ display: "flex", gap: "14px", alignItems: "flex-start" }}>
            <div className="service-icon-box" style={{ background: "var(--pantone-butter)" }}>
              <Stethoscope size={24} strokeWidth={2.5} />
            </div>
            <div>
              <span className="mini-pill" style={{ background: "var(--pantone-lilac)", marginBottom: "6px" }}>
                {t.hospitalDemoTag}
              </span>
              <div style={{ fontFamily: "var(--font-ui-bold)", fontSize: "1.1rem", fontWeight: 800 }}>
                {t.hospitalDemoTitle}
              </div>
              <div style={{ fontSize: "0.88rem", marginTop: "4px", color: "var(--ink-soft)" }}>
                {t.hospitalDemoDesc}
              </div>
            </div>
          </div>
          <ArrowRight size={20} strokeWidth={2.6} style={{ flexShrink: 0 }} />
        </div>
      </button>

      <div className="row-actions">
        <button type="button" className="btn-secondary" onClick={onBack}>
          <ArrowLeft size={18} strokeWidth={2.6} />
          {t.back}
        </button>
      </div>
    </section>
  );
}
