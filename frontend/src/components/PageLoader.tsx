import { useEffect, useRef, useState } from "react";
import { animate, svg } from "animejs";
import { LogoMark } from "./Icons";

interface PageLoaderProps {
  onDone: () => void;
}

export function PageLoader({ onDone }: PageLoaderProps) {
  const [progress, setProgress] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let doneTimer = 0;

    if (reduced) {
      setProgress(100);
      setLeaving(true);
      doneTimer = window.setTimeout(onDone, 120);
      return () => window.clearTimeout(doneTimer);
    }

    const counter = { val: 0 };
    const counterAnim = animate(counter, {
      val: 100,
      duration: 520,
      ease: "outCubic",
      onUpdate: () => {
        setProgress(Math.round(counter.val));
      },
      onComplete: () => {
        setLeaving(true);
        doneTimer = window.setTimeout(onDone, 440);
      },
    });

    const ringAnim = root
      ? animate(svg.createDrawable(root.querySelectorAll(".loader-ring-circle")), {
          draw: ["0 0", "0 1"],
          duration: 520,
          ease: "outCubic",
        })
      : null;

    const sparkAnim = root
      ? animate(root.querySelectorAll(".loader-spark"), {
          scale: [0.72, 1],
          rotate: [-20, 0],
          duration: 460,
          ease: "outBack(1.3)",
        })
      : null;

    return () => {
      counterAnim.revert();
      ringAnim?.revert();
      sparkAnim?.revert();
      if (doneTimer) window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div ref={rootRef} className={`page-loader ${leaving ? "leaving" : ""}`} aria-hidden={leaving}>
      <div className="loader-center">
        <div className="loader-ring-wrap" aria-hidden="true">
          <svg viewBox="0 0 88 88" width="88" height="88">
            <circle
              cx="44"
              cy="44"
              r="40"
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1.5"
            />
            <circle
              className="loader-ring-circle"
              cx="44"
              cy="44"
              r="40"
              fill="none"
              stroke="#cf8047"
              strokeWidth="1.75"
              transform="rotate(-90 44 44)"
            />
          </svg>
          <span className="loader-spark">
            <LogoMark size={30} />
          </span>
        </div>

        <div className="loader-brand">
          <span>ClearDesk</span>
        </div>
        <p className="loader-tag">Every rule and visit, made clear in your language.</p>
      </div>

      <div className="loader-progress">
        <div className="loader-track">
          <div className="loader-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="loader-meta">
          <span>Loading</span>
          <strong>{String(progress).padStart(3, "0")}</strong>
        </div>
      </div>
    </div>
  );
}
