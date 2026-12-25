import { useEffect, useRef } from "react";
import { animate, stagger, svg } from "animejs";

interface HeroContoursProps {
  ready: boolean;
}

function makeContourPath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  wobbleAmp: number,
  lobes: number,
  phase: number,
  steps = 72,
): string {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const wave =
      Math.sin(a * lobes + phase) * wobbleAmp +
      Math.cos(a * (lobes + 1) - phase * 0.6) * (wobbleAmp * 0.45);
    pts.push({
      x: cx + Math.cos(a) * (rx + wave),
      y: cy + Math.sin(a) * (ry + wave * 0.72),
    });
  }

  let d = "";
  for (let i = 0; i < steps; i++) {
    const p0 = pts[(i - 1 + steps) % steps];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % steps];
    const p3 = pts[(i + 2) % steps];
    if (i === 0) d += `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} `;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += `C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)} `;
  }
  return d + "Z";
}

const INNER_CONTOURS = [
  { rx: 195, ry: 120, amp: 10, lobes: 3, phase: 0.2, accent: false, width: 1.15, op: 0.14 },
  { rx: 280, ry: 170, amp: 16, lobes: 3, phase: 0.9, accent: true, width: 1.45, op: 0.34 },
  { rx: 375, ry: 225, amp: 20, lobes: 4, phase: 1.4, accent: false, width: 1.05, op: 0.11 },
  { rx: 475, ry: 280, amp: 24, lobes: 3, phase: 2.1, accent: false, width: 1.0, op: 0.1 },
].map((c, idx) => ({ ...c, id: `in-${idx}`, d: makeContourPath(720, 380, c.rx, c.ry, c.amp, c.lobes, c.phase) }));

const OUTER_CONTOURS = [
  { rx: 580, ry: 340, amp: 28, lobes: 4, phase: 0.5, accent: true, width: 1.35, op: 0.25 },
  { rx: 695, ry: 408, amp: 30, lobes: 3, phase: 1.8, accent: false, width: 1.0, op: 0.09 },
  { rx: 825, ry: 482, amp: 34, lobes: 4, phase: 2.7, accent: false, width: 0.95, op: 0.08 },
  { rx: 975, ry: 565, amp: 38, lobes: 3, phase: 1.1, accent: false, width: 0.9, op: 0.07 },
].map((c, idx) => ({ ...c, id: `out-${idx}`, d: makeContourPath(720, 380, c.rx, c.ry, c.amp, c.lobes, c.phase) }));

export function HeroContours({ ready }: HeroContoursProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const parallaxRef = useRef<SVGGElement | null>(null);
  const rippleRef = useRef<SVGCircleElement | null>(null);

  // One-shot entrance line draw on load (breathing itself runs on pure GPU CSS)
  useEffect(() => {
    if (!ready) return;
    const svgEl = svgRef.current;
    if (!svgEl) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const paths = svgEl.querySelectorAll(".contour-line");
    const drawAnim = animate(svg.createDrawable(paths), {
      draw: ["0 0", "0 1"],
      duration: 1400,
      delay: stagger(90),
      ease: "outCubic",
    });

    return () => {
      drawAnim.revert();
    };
  }, [ready]);

  // Lightweight rAF parallax + click ripple (no per-frame anime instances during mousemove)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const hero = wrapRef.current?.parentElement;
    const parallax = parallaxRef.current;
    const ripple = rippleRef.current;
    if (!hero || !parallax || !ripple) return;

    let heroRect = hero.getBoundingClientRect();
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let raf = 0;

    function tick() {
      raf = 0;
      if (!parallax) return;
      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;
      parallax.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0)`;
      if (Math.abs(targetX - curX) > 0.1 || Math.abs(targetY - curY) > 0.1) {
        raf = window.requestAnimationFrame(tick);
      }
    }

    const onResize = () => {
      heroRect = hero.getBoundingClientRect();
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      targetX = ((e.clientX - (heroRect.left + heroRect.width / 2)) / Math.max(heroRect.width / 2, 1)) * 16;
      targetY = ((e.clientY - (heroRect.top + heroRect.height / 2)) / Math.max(heroRect.height / 2, 1)) * 10;
      if (!raf) raf = window.requestAnimationFrame(tick);
    };

    const onLeave = () => {
      targetX = 0;
      targetY = 0;
      if (!raf) raf = window.requestAnimationFrame(tick);
    };

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, a, input")) return;
      const sx = ((e.clientX - heroRect.left) / Math.max(heroRect.width, 1)) * 1440;
      const sy = ((e.clientY - heroRect.top) / Math.max(heroRect.height, 1)) * 760;
      ripple.setAttribute("cx", sx.toFixed(1));
      ripple.setAttribute("cy", sy.toFixed(1));
      animate(ripple, {
        r: [16, 860],
        opacity: [0.42, 0],
        strokeWidth: [2.2, 0.5],
        duration: 1450,
        ease: "outCubic",
        composition: "replace",
      });
    };

    window.addEventListener("resize", onResize, { passive: true });
    hero.addEventListener("pointermove", onMove, { passive: true });
    hero.addEventListener("pointerleave", onLeave);
    hero.addEventListener("click", onClick);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", onLeave);
      hero.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <div ref={wrapRef} className="hero-contours-bg" aria-hidden="true">
      <svg
        ref={svgRef}
        viewBox="0 0 1440 760"
        preserveAspectRatio="xMidYMid slice"
        className="hero-contours-svg"
      >
        <g ref={parallaxRef} className="hero-contours-parallax">
          <g className="contour-breath-a">
            {INNER_CONTOURS.map((c) => (
              <path
                key={c.id}
                className="contour-line"
                d={c.d}
                fill="none"
                stroke={c.accent ? "#b15f2c" : "#111111"}
                strokeOpacity={c.op}
                strokeWidth={c.width}
                strokeLinecap="round"
              />
            ))}
          </g>
          <g className="contour-breath-b">
            {OUTER_CONTOURS.map((c) => (
              <path
                key={c.id}
                className="contour-line"
                d={c.d}
                fill="none"
                stroke={c.accent ? "#b15f2c" : "#111111"}
                strokeOpacity={c.op}
                strokeWidth={c.width}
                strokeLinecap="round"
              />
            ))}
          </g>
        </g>

        <circle
          ref={rippleRef}
          cx="720"
          cy="380"
          r="16"
          fill="none"
          stroke="#b15f2c"
          strokeWidth="2"
          opacity="0"
        />
      </svg>
    </div>
  );
}
