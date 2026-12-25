import { useEffect } from "react";
import { CloseXIcon, LogoMark } from "./Icons";
import { useClock } from "../utils/motion";

interface NavOverlayProps {
  open: boolean;
  origin: { x: number; y: number };
  onClose: () => void;
  onNavigate: (target: string) => void;
  onOpenHelper: () => void;
}

const ITEMS = [
  { num: "01", label: "Home", target: "home" },
  { num: "02", label: "Sectors", target: "sectors" },
  { num: "03", label: "How it works", target: "about" },
  { num: "04", label: "Examples", target: "examples" },
  { num: "05", label: "Hospital Visit Guide", target: "hospital_guide" },
  { num: "06", label: "Ask Helper", target: "helper" },
];

export function NavOverlay({
  open,
  origin,
  onClose,
  onNavigate,
  onOpenHelper,
}: NavOverlayProps) {
  const clock = useClock();

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div
      className={`nav-overlay ${open ? "open" : ""}`}
      data-lenis-prevent
      style={
        {
          "--origin-x": `${origin.x}px`,
          "--origin-y": `${origin.y}px`,
        } as React.CSSProperties
      }
      aria-hidden={!open}
    >
      <div className="shell nav-overlay-top" style={{ width: "100%" }}>
        <div className="loader-brand" style={{ fontSize: "1.15rem" }}>
          <LogoMark size={20} />
          <span>ClearDesk</span>
        </div>

        <button
          type="button"
          className="menu-btn"
          style={{
            background: "transparent",
            borderColor: "rgba(255,255,255,0.22)",
            color: "#fff",
          }}
          onClick={onClose}
        >
          <CloseXIcon size={14} />
          <span>Close</span>
        </button>
      </div>

      <nav className="shell nav-overlay-list" style={{ width: "100%" }}>
        {ITEMS.map((item, idx) => (
          <button
            key={item.target}
            type="button"
            className="nav-big-btn"
            style={{ transitionDelay: open ? `${idx * 45 + 70}ms` : "0ms" }}
            onClick={() => {
              onClose();
              if (item.target === "helper") onOpenHelper();
              else onNavigate(item.target);
            }}
          >
            <span className="idx">{item.num}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="shell nav-overlay-foot" style={{ width: "100%" }}>
        <span>Local time — {clock.time}</span>
        <button
          type="button"
          style={{ color: "#fff", textDecoration: "underline", textUnderlineOffset: "4px" }}
          onClick={() => {
            onClose();
            onOpenHelper();
          }}
        >
          Ask ClearDesk Helper →
        </button>
      </div>
    </div>
  );
}
