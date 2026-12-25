import { useEffect, useRef, useState } from "react";
import { animate, stagger, svg } from "animejs";
import type { Language } from "../types";

interface InteractiveGlobeProps {
  language: Language;
  active: boolean;
  onSelectPack: (packId: string) => void;
}

const ORBIT_NODES: {
  packId: string;
  angle: number;
  label: Record<Language, string>;
  meta: Record<Language, string>;
  orbit: "outer" | "inner";
}[] = [
  {
    packId: "india_bank",
    angle: 0,
    orbit: "outer",
    label: { en: "Bank", hi: "बैंक", bn: "ব্যাংক" },
    meta: { en: "4 benefits · Jan Dhan & cover", hi: "4 योजनाएं · जन धन व बीमा", bn: "৪টি প্রকল্প · জন ধন ও বিমা" },
  },
  {
    packId: "india_post",
    angle: 180,
    orbit: "outer",
    label: { en: "Post", hi: "डाकघर", bn: "ডাকঘর" },
    meta: { en: "4 benefits · SSY, SCSS, MIS", hi: "4 योजनाएं · SSY, SCSS, MIS", bn: "৪টি প্রকল্প · SSY, SCSS, MIS" },
  },
  {
    packId: "wb_hospital",
    angle: 90,
    orbit: "inner",
    label: { en: "Hospital", hi: "अस्पताल", bn: "হাসপাতাল" },
    meta: { en: "3 benefits · Health cover", hi: "3 योजनाएं · स्वास्थ्य कवर", bn: "৩টি প্রকল্প · স্বাস্থ্য বিমা" },
  },
  {
    packId: "wb_students",
    angle: 270,
    orbit: "inner",
    label: { en: "Students", hi: "छात्र", bn: "ছাত্রছাত্রী" },
    meta: { en: "5 benefits · Scholarships", hi: "5 योजनाएं · छात्रवृत्ति", bn: "৫টি প্রকল্প · বৃত্তি" },
  },
];

const HINT_COPY: Record<Language, string> = {
  en: "Hover or tap an orbiting counter — click to start checking",
  hi: "घूमते किसी काउंटर पर टैप करें — सीधे जांच शुरू होगी",
  bn: "ঘুরতে থাকা যেকোনো কাউন্টারে ট্যাপ করুন — সরাসরি যাচাই শুরু হবে",
};

export function InteractiveGlobe({ language, active, onSelectPack }: InteractiveGlobeProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const outerRingRef = useRef<SVGGElement | null>(null);
  const innerRingRef = useRef<SVGGElement | null>(null);
  const rippleRef = useRef<SVGCircleElement | null>(null);
  const tiltRef = useRef<SVGGElement | null>(null);
  const [focusedId, setFocusedId] = useState<string>("india_bank");

  const activeNode = ORBIT_NODES.find((n) => n.packId === focusedId) ?? ORBIT_NODES[0];

  // Draw latitude/longitude meridians when scrolled into view
  useEffect(() => {
    if (!active) return;
    const svgEl = svgRef.current;
    if (!svgEl) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lines = svgEl.querySelectorAll(".globe-wire");
    const drawAnim = animate(svg.createDrawable(lines), {
      draw: ["0 0", "0 1"],
      duration: 1100,
      delay: stagger(110),
      ease: "outCubic",
    });

    const corePulse = animate(svgEl.querySelectorAll(".globe-core-dot"), {
      scale: [1, 1.55],
      opacity: [0.95, 0.4],
      duration: 1300,
      alternate: true,
      loop: true,
      ease: "inOutSine",
    });

    return () => {
      drawAnim.revert();
      corePulse.revert();
    };
  }, [active]);

  // Continuous smooth counter-orbiting rings + upright label stabilization
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const outer = outerRingRef.current;
    const inner = innerRingRef.current;
    if (!outer || !inner) return;

    const outerAnim = animate(outer, {
      rotate: 360,
      duration: 28000,
      loop: true,
      ease: "linear",
    });
    const innerAnim = animate(inner, {
      rotate: -360,
      duration: 22000,
      loop: true,
      ease: "linear",
    });
    const outerLabels = animate(outer.querySelectorAll(".orbit-upright"), {
      rotate: -360,
      duration: 28000,
      loop: true,
      ease: "linear",
    });
    const innerLabels = animate(inner.querySelectorAll(".orbit-upright"), {
      rotate: 360,
      duration: 22000,
      loop: true,
      ease: "linear",
    });

    return () => {
      outerAnim.revert();
      innerAnim.revert();
      outerLabels.revert();
      innerLabels.revert();
    };
  }, []);

  function fireRipple() {
    const ring = rippleRef.current;
    if (!ring || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    animate(ring, {
      r: [12, 130],
      opacity: [0.85, 0],
      strokeWidth: [3, 0.6],
      duration: 820,
      ease: "outExpo",
      composition: "replace",
    });
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = wrapRef.current?.getBoundingClientRect();
    const tilt = tiltRef.current;
    if (!box || !tilt) return;
    const dx = ((e.clientX - (box.left + box.width / 2)) / (box.width / 2)) * 10;
    const dy = ((e.clientY - (box.top + box.height / 2)) / (box.height / 2)) * 10;
    animate(tilt, {
      translateX: dx,
      translateY: dy,
      duration: 360,
      ease: "outQuad",
      composition: "replace",
    });
  }

  function handlePointerLeave() {
    const tilt = tiltRef.current;
    if (!tilt) return;
    animate(tilt, {
      translateX: 0,
      translateY: 0,
      duration: 520,
      ease: "outBack(1.3)",
      composition: "replace",
    });
  }

  function handleSelectNode(packId: string) {
    setFocusedId(packId);
    fireRipple();
    onSelectPack(packId);
  }

  return (
    <div className="globe-stage-wrap">
      <div
        ref={wrapRef}
        className="globe-interactive-box"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={fireRipple}
      >
        <svg
          ref={svgRef}
          viewBox="-172 -172 344 344"
          className="globe-interactive-svg"
          role="img"
          aria-label="Interactive globe of Haq Finder counters"
        >
          {/* Expanding radar pulse triggered on hover/click */}
          <circle
            ref={rippleRef}
            cx="0"
            cy="0"
            r="12"
            fill="none"
            stroke="#b15f2c"
            strokeWidth="2"
            opacity="0"
          />

          {/* Tilting wireframe globe core */}
          <g ref={tiltRef}>
            <circle className="globe-wire" cx="0" cy="0" r="68" fill="none" stroke="#111111" strokeOpacity="0.26" strokeWidth="1.4" />
            <ellipse className="globe-wire" cx="0" cy="0" rx="34" ry="68" fill="none" stroke="#111111" strokeOpacity="0.22" strokeWidth="1.2" />
            <ellipse className="globe-wire" cx="0" cy="0" rx="54" ry="68" fill="none" stroke="#111111" strokeOpacity="0.16" strokeWidth="1.1" />
            <line className="globe-wire" x1="-68" y1="0" x2="68" y2="0" stroke="#111111" strokeOpacity="0.22" strokeWidth="1.2" />
            <ellipse className="globe-wire" cx="0" cy="-28" rx="61" ry="11" fill="none" stroke="#111111" strokeOpacity="0.16" strokeWidth="1.1" />
            <ellipse className="globe-wire" cx="0" cy="28" rx="61" ry="11" fill="none" stroke="#111111" strokeOpacity="0.16" strokeWidth="1.1" />
            <circle cx="0" cy="0" r="14" fill="#0a0a0a" />
            <circle className="globe-core-dot" cx="0" cy="0" r="5" fill="#cf8047" />
          </g>

          {/* Dashed orbit tracks */}
          <circle cx="0" cy="0" r="98" fill="none" stroke="#111111" strokeOpacity="0.14" strokeWidth="1.1" strokeDasharray="4 6" />
          <circle cx="0" cy="0" r="128" fill="none" stroke="#b15f2c" strokeOpacity="0.28" strokeWidth="1.1" strokeDasharray="3 7" />

          {/* Outer orbit nodes: Bank & Post */}
          <g ref={outerRingRef} style={{ transformOrigin: "0px 0px" }}>
            {ORBIT_NODES.filter((n) => n.orbit === "outer").map((node) => {
              const rad = (node.angle * Math.PI) / 180;
              const x = Math.cos(rad) * 128;
              const y = Math.sin(rad) * 128;
              const isSelected = focusedId === node.packId;
              return (
                <g
                  key={node.packId}
                  transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}
                  className="orbit-node-btn"
                  onPointerEnter={() => {
                    setFocusedId(node.packId);
                    fireRipple();
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectNode(node.packId);
                  }}
                >
                  <g className="orbit-upright" style={{ transformOrigin: "0px 0px" }}>
                    <circle
                      r={isSelected ? 19 : 15}
                      fill={isSelected ? "#b15f2c" : "#0a0a0a"}
                      stroke="#ffffff"
                      strokeWidth="2.5"
                    />
                    <text
                      y="32"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      fill="#111111"
                    >
                      {node.label[language]}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>

          {/* Inner orbit nodes: Hospital & Students */}
          <g ref={innerRingRef} style={{ transformOrigin: "0px 0px" }}>
            {ORBIT_NODES.filter((n) => n.orbit === "inner").map((node) => {
              const rad = (node.angle * Math.PI) / 180;
              const x = Math.cos(rad) * 98;
              const y = Math.sin(rad) * 98;
              const isSelected = focusedId === node.packId;
              return (
                <g
                  key={node.packId}
                  transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}
                  className="orbit-node-btn"
                  onPointerEnter={() => {
                    setFocusedId(node.packId);
                    fireRipple();
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectNode(node.packId);
                  }}
                >
                  <g className="orbit-upright" style={{ transformOrigin: "0px 0px" }}>
                    <circle
                      r={isSelected ? 17 : 13}
                      fill={isSelected ? "#b15f2c" : "#ffffff"}
                      stroke={isSelected ? "#ffffff" : "#0a0a0a"}
                      strokeWidth="2.2"
                    />
                    <text
                      y="29"
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="600"
                      fill="#111111"
                    >
                      {node.label[language]}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Live readout chip synced to hovered/tapped orbiting node */}
      <button
        type="button"
        className="globe-readout-pill"
        onClick={() => handleSelectNode(activeNode.packId)}
      >
        <span className="globe-readout-dot" aria-hidden="true" />
        <span className="globe-readout-text">
          <strong>{activeNode.label[language]}</strong>
          <small>{activeNode.meta[language]}</small>
        </span>
      </button>
      <p className="globe-hint-caption">{HINT_COPY[language]}</p>
    </div>
  );
}
