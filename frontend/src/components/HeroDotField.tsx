import { useEffect, useRef } from "react";
import { animate, stagger } from "animejs";

const COLS = 15;
const ROWS = 7;
const TOTAL = COLS * ROWS;

interface HeroDotFieldProps {
  ready: boolean;
}

export function HeroDotField({ ready }: HeroDotFieldProps) {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const lastRippleRef = useRef<number>(0);

  // Initial signature anime.js center-out wave once loader exits
  useEffect(() => {
    if (!ready) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const grid = gridRef.current;
    if (!grid) return;
    const dots = grid.querySelectorAll(".hero-dot-cell");
    const wave = animate(dots, {
      scale: [
        { to: 1.9, duration: 280, ease: "outCubic" },
        { to: 1, duration: 520, ease: "inOutQuad" },
      ],
      opacity: [
        { to: 0.42, duration: 280 },
        { to: 0.14, duration: 520 },
      ],
      delay: stagger(42, { grid: [COLS, ROWS], from: "center" }),
    });
    return () => {
      wave.revert();
    };
  }, [ready]);

  // Listen to pointer clicks/moves on parent #home without blocking buttons
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const grid = gridRef.current;
    const hero = grid?.parentElement;
    if (!grid || !hero) return;

    function fireWaveFromPoint(clientX: number, clientY: number, strong: boolean) {
      if (!grid) return;
      const now = performance.now();
      if (!strong && now - lastRippleRef.current < 260) return;
      lastRippleRef.current = now;

      const rect = grid.getBoundingClientRect();
      const nx = Math.max(0, Math.min(0.999, (clientX - rect.left) / Math.max(rect.width, 1)));
      const ny = Math.max(0, Math.min(0.999, (clientY - rect.top) / Math.max(rect.height, 1)));
      const col = Math.floor(nx * COLS);
      const row = Math.floor(ny * ROWS);
      const idx = row * COLS + col;

      const dots = grid.querySelectorAll(".hero-dot-cell");
      animate(dots, {
        scale: [
          { to: strong ? 2.5 : 1.75, duration: strong ? 260 : 220, ease: "outCubic" },
          { to: 1, duration: strong ? 620 : 420, ease: "outQuad" },
        ],
        ...(strong
          ? {
              backgroundColor: [
                { to: "#b15f2c", duration: 220 },
                { to: "#111111", duration: 640 },
              ],
            }
          : {}),
        opacity: [
          { to: strong ? 0.65 : 0.34, duration: 220 },
          { to: 0.14, duration: strong ? 640 : 420 },
        ],
        delay: stagger(strong ? 36 : 24, { grid: [COLS, ROWS], from: idx }),
        composition: "replace",
      });
    }

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, a, input")) return;
      fireWaveFromPoint(e.clientX, e.clientY, true);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      fireWaveFromPoint(e.clientX, e.clientY, false);
    };

    hero.addEventListener("click", onClick);
    hero.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      hero.removeEventListener("click", onClick);
      hero.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div ref={gridRef} className="hero-dot-field" aria-hidden="true">
      {Array.from({ length: TOTAL }).map((_, i) => (
        <span key={i} className="hero-dot-cell" />
      ))}
    </div>
  );
}
