import { Stethoscope, Wifi, WifiOff } from "lucide-react";
import type { HealthResponse, Language, Screen } from "../types";
import type { UiStrings } from "../i18n";

interface TopBarProps {
  t: UiStrings;
  screen: Screen;
  language: Language;
  online: boolean;
  health: HealthResponse | null;
  onGoHome: () => void;
  onSwitchLanguage: (lang: Language) => void;
  onOpenHospitalDemo: () => void;
}

const STEP_INDEX: Record<Screen, number> = {
  language: 0,
  service: 1,
  consent: 2,
  question: 3,
  result: 4,
  next_step: 5,
  hospital_demo: 1,
};

const LANG_CHIPS: { code: Language; short: string }[] = [
  { code: "bn", short: "বাংলা" },
  { code: "hi", short: "हिन्दी" },
  { code: "en", short: "EN" },
];

export function TopBar({
  t,
  screen,
  language,
  online,
  health,
  onGoHome,
  onSwitchLanguage,
  onOpenHospitalDemo,
}: TopBarProps) {
  const activeStep = STEP_INDEX[screen];

  return (
    <>
      <header className="masthead-bar no-print">
        <div className="masthead-accent-strip" aria-hidden="true" />
        <div className="masthead-inner">
          <button type="button" className="brand-stamp-btn" onClick={onGoHome}>
            <span className="postage-stamp" aria-hidden="true">
              <span>HAQ</span>
            </span>
            <span className="brand-wordmark">
              <strong>Haq Finder</strong>
              <small>{t.brandTag}</small>
            </span>
          </button>

          <div className="top-actions">
            <div className="lang-switcher" role="group" aria-label="Language">
              {LANG_CHIPS.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  className={`lang-chip ${language === c.code ? "active" : ""}`}
                  onClick={() => onSwitchLanguage(c.code)}
                >
                  {c.short}
                </button>
              ))}
            </div>

            <button type="button" className="masthead-pill" onClick={onOpenHospitalDemo}>
              <Stethoscope size={15} strokeWidth={2.5} />
              <span className="hide-xs">{t.hospitalDemoTag}</span>
            </button>

            {!online ? (
              <span className="mode-chip offline">
                <WifiOff size={14} strokeWidth={2.5} />
                <span>{t.offlineChip}</span>
              </span>
            ) : (
              <span className="mode-chip online">
                <span className="dot" aria-hidden="true" />
                <Wifi size={14} strokeWidth={2.5} />
                <span>{health?.sarvam_mode === "live" ? t.liveMode : t.mockMode}</span>
              </span>
            )}
          </div>
        </div>
      </header>

      {screen !== "language" && screen !== "hospital_demo" && (
        <div className="stepper-wrap no-print">
          <span className="step-counter-mono">0{activeStep + 1} / 06</span>
          <div className="stepper" aria-label="Progress">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className={`step-seg ${idx < activeStep ? "done" : idx === activeStep ? "active" : ""}`}
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
}
