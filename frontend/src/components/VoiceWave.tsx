import { useEffect, useRef } from "react";
import { animate, stagger } from "animejs";

interface VoiceWaveProps {
  active: boolean;
  tone?: "light" | "dark" | "accent";
  bars?: number;
}

export function VoiceWave({ active, tone = "accent", bars = 5 }: VoiceWaveProps) {
  const wrapRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const root = wrapRef.current;
    if (!root) return;
    const nodes = root.querySelectorAll(".voice-wave-bar");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !active) {
      nodes.forEach((n, i) => {
        (n as HTMLElement).style.transform = `scaleY(${i % 2 === 0 ? 0.45 : 0.7})`;
      });
      return;
    }

    const anim = animate(nodes, {
      scaleY: [0.3, 1],
      duration: 420,
      delay: stagger(85, { from: "center" }),
      alternate: true,
      loop: true,
      ease: "inOutSine",
    });

    return () => {
      anim.revert();
    };
  }, [active]);

  return (
    <span ref={wrapRef} className={`voice-wave ${tone} ${active ? "active" : ""}`} aria-hidden="true">
      {Array.from({ length: bars }).map((_, idx) => (
        <span key={idx} className="voice-wave-bar" />
      ))}
    </span>
  );
}
