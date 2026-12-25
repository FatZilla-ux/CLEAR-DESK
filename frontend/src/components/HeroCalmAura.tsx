import { useEffect, useRef } from "react";
import { animate, svg } from "animejs";

const RINGS = [36, 56, 76, 98, 118];
const INFINITY_PATH =
  "M 0 0 C 32 -42, 86 -42, 86 0 C 86 42, 32 42, 0 0 C -32 -42, -86 -42, -86 0 C -86 42, -32 42, 0 0 Z";

export function HeroCalmAura() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const rippleRef = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    const svgEl = svgRef.current;
    if (!root || !svgEl) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Keep gliding bead continuously smooth with zero pause/freeze traps
    const infPath = svgEl.querySelector<SVGPathElement>(".calm-inf-path");
    const bead = svgEl.querySelector<SVGCircleElement>(".calm-inf-bead");
    const beadAnim =
      infPath && bead
        ? animate(bead, {
            ...svg.createMotionPath(infPath),
            duration: 9200,
            loop: true,
            ease: "inOutSine",
          })
        : null;

    return () => {
      beadAnim?.revert();
    };
  }, []);

  function triggerZenRipple() {
    const r = rippleRef.current;
    if (!r || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    animate(r, {
      r: [14, 134],
      opacity: [0.55, 0],
      strokeWidth: [2.2, 0.5],
      duration: 1350,
      ease: "outCubic",
      composition: "replace",
    });
  }

  return (
    <div
      ref={rootRef}
      className="hero-calm-slot"
      onPointerEnter={triggerZenRipple}
      onClick={triggerZenRipple}
      aria-hidden="true"
    >
      <svg ref={svgRef} viewBox="-145 -145 290 290" className="hero-calm-svg">
        <circle
          ref={rippleRef}
          cx="0"
          cy="0"
          r="14"
          fill="none"
          stroke="#b15f2c"
          strokeWidth="1.8"
          opacity="0"
        />

        {/* Pure GPU CSS breathing concentric rings */}
        <g className="calm-ring-breath">
          {RINGS.map((radius, i) => (
            <circle
              key={radius}
              cx="0"
              cy="0"
              r={radius}
              fill="none"
              stroke={i === 2 ? "#b15f2c" : "#111111"}
              strokeOpacity={i === 2 ? 0.34 : 0.14}
              strokeWidth={i === 2 ? "1.35" : "1"}
            />
          ))}
        </g>

        {/* Pure GPU CSS counter-drifting ellipses */}
        <g className="calm-petal-a">
          <ellipse
            cx="0"
            cy="0"
            rx="108"
            ry="44"
            fill="none"
            stroke="#111111"
            strokeOpacity="0.16"
            strokeWidth="1"
            strokeDasharray="3 7"
          />
          <circle cx="108" cy="0" r="3.5" fill="#0a0a0a" opacity="0.65" />
          <circle cx="-108" cy="0" r="3" fill="#b15f2c" opacity="0.85" />
        </g>

        <g className="calm-petal-b">
          <ellipse
            cx="0"
            cy="0"
            rx="44"
            ry="108"
            fill="none"
            stroke="#b15f2c"
            strokeOpacity="0.22"
            strokeWidth="1"
          />
          <circle cx="0" cy="-108" r="3" fill="#0a0a0a" opacity="0.55" />
        </g>

        <path
          className="calm-inf-path"
          d={INFINITY_PATH}
          fill="none"
          stroke="#b15f2c"
          strokeOpacity="0.34"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <circle
          className="calm-inf-bead"
          cx="0"
          cy="0"
          r="5"
          fill="#b15f2c"
          stroke="#e7e6e3"
          strokeWidth="2"
        />

        <circle cx="0" cy="0" r="18" fill="#0a0a0a" />
        <g className="calm-spark-spin">
          <path
            d="M 0 -10 C 1 -4, 4 -1, 10 0 C 4 1, 1 4, 0 10 C -1 4, -4 1, -10 0 C -4 -1, -1 -4, 0 -10 Z"
            fill="#cf8047"
          />
        </g>
      </svg>
    </div>
  );
}
