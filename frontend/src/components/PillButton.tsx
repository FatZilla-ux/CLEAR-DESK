import type { ReactNode } from "react";
import { ArrowRightIcon, ArrowUpRightIcon } from "./Icons";
import { useMagnetic } from "../utils/motion";

interface PillButtonProps {
  children: ReactNode;
  variant?: "dark" | "light" | "outline" | "accent";
  arrow?: "right" | "up-right" | "none";
  loading?: boolean;
  loadingText?: string;
  type?: "button" | "submit";
  disabled?: boolean;
  fullWidth?: boolean;
  onClick?: () => void;
}

export function PillButton({
  children,
  variant = "dark",
  arrow = "none",
  loading = false,
  loadingText = "Working…",
  type = "button",
  disabled = false,
  fullWidth = false,
  onClick,
}: PillButtonProps) {
  const magneticRef = useMagnetic<HTMLButtonElement>(6);

  return (
    <button
      ref={magneticRef}
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`pill-btn ${variant} ${arrow !== "none" ? `has-arrow ${arrow}` : ""}`}
      style={fullWidth ? { width: "100%", justifyContent: "space-between" } : undefined}
    >
      <span>{loading ? loadingText : children}</span>
      {loading ? (
        <span className="pill-arrow" aria-hidden="true">
          <span className="pill-spinner" />
        </span>
      ) : arrow !== "none" ? (
        <span className="pill-arrow" aria-hidden="true">
          {arrow === "right" ? <ArrowRightIcon size={16} /> : <ArrowUpRightIcon size={16} />}
        </span>
      ) : null}
    </button>
  );
}
