import { useCallback, useEffect, useRef, useState } from "react";
import { animate, createTimeline, stagger, svg } from "animejs";
import { Mic, Play, ShieldCheck } from "lucide-react";
import type { Language } from "../types";

interface VoiceSignalMapProps {
  language: Language;
  active: boolean;
}

const COPY: Record<
  Language,
  {
    voiceLabel: string;
    voiceSub: string;
    hubLabel: string;
    hubSub: string;
    traceBtn: string;
    note: string;
    phases: [string, string, string, string];
    outcomes: { id: string; title: string; sub: string }[];
  }
> = {
  en: {
    voiceLabel: "Any question",
    voiceSub: "Voice or tap",
    hubLabel: "Clear rules",
    hubSub: "Plain words",
    traceBtn: "Trace a question",
    note: "Built to simplify confusing rules, forms, or visits anywhere — starting today with bank, post office, hospital, and student guides.",
    phases: [
      "Ready — tap to watch how one question flows.",
      "1. Listens to your question in plain Bengali, Hindi, or English.",
      "2. Checks published official rules — never guesses.",
      "3. Delivers a clear answer, reason, papers list, and next step.",
    ],
    outcomes: [
      { id: "answer", title: "Plain answer", sub: "What applies to you" },
      { id: "reason", title: "Exact reason", sub: "Rule met or missed" },
      { id: "papers", title: "Papers list", sub: "What to bring once" },
      { id: "desk", title: "Next desk", sub: "Where to go & link" },
    ],
  },
  hi: {
    voiceLabel: "कोई भी सवाल",
    voiceSub: "बोलें या दबाएं",
    hubLabel: "साफ़ नियम",
    hubSub: "आसान भाषा",
    traceBtn: "एक सवाल देखें",
    note: "किसी भी उलझन भरे नियम, फॉर्म या दफ़्तर के काम को आसान बनाने के लिए — शुरुआत बैंक, डाकघर, अस्पताल और छात्र गाइड से।",
    phases: [
      "तैयार — देखें कि एक सवाल कैसे आसान जवाब बनता है।",
      "1. आपका सवाल आपकी अपनी भाषा में सुनता है।",
      "2. केवल सरकारी नियम जांचता है — अंदाज़ा नहीं लगाता।",
      "3. साफ़ जवाब, कारण, कागज़ की सूची और अगला कदम देता है।",
    ],
    outcomes: [
      { id: "answer", title: "साफ़ जवाब", sub: "क्या लागू होता है" },
      { id: "reason", title: "असली कारण", sub: "शर्त मिली या नहीं" },
      { id: "papers", title: "कागज़ सूची", sub: "एक बार साथ लाएं" },
      { id: "desk", title: "सही काउंटर", sub: "कहाँ जाएं व लिंक" },
    ],
  },
  bn: {
    voiceLabel: "যেকোনো প্রশ্ন",
    voiceSub: "বলুন বা ট্যাপ",
    hubLabel: "সহজ নিয়ম",
    hubSub: "স্পষ্ট ভাষা",
    traceBtn: "একটি প্রশ্ন দেখুন",
    note: "যেকোনো জটিল নিয়ম, ফর্ম বা অফিসের কাজ সহজ করতে তৈরি — আজ শুরু ব্যাংক, ডাকঘর, হাসপাতাল ও ছাত্র গাইড দিয়ে।",
    phases: [
      "প্রস্তুত — দেখুন একটি প্রশ্ন কীভাবে সহজ উত্তর হয়।",
      "১. আপনার নিজের ভাষায় প্রশ্ন শোনে।",
      "২. শুধু সরকারি নিয়ম যাচাই করে — অনুমান করে না।",
      "৩. পরিষ্কার উত্তর, কারণ, কাগজের তালিকা ও পরের ধাপ দেয়।",
    ],
    outcomes: [
      { id: "answer", title: "সহজ উত্তর", sub: "কোনটি প্রযোজ্য" },
      { id: "reason", title: "আসল কারণ", sub: "শর্ত মিলেছে কি না" },
      { id: "papers", title: "কাগজের তালিকা", sub: "একবারেই সঙ্গে আনুন" },
      { id: "desk", title: "সঠিক ডেস্ক", sub: "কোথায় যাবেন ও লিঙ্ক" },
    ],
  },
};

const OUTCOME_PATHS = [
  "M 186 120 C 232 120, 240 30, 314 30",
  "M 186 120 C 232 120, 244 90, 314 90",
  "M 186 120 C 232 120, 244 150, 314 150",
  "M 186 120 C 232 120, 240 210, 314 210",
];
const INPUT_PATH = "M 32 120 L 146 120";

export function VoiceSignalMap({ language, active }: VoiceSignalMapProps) {
  const c = COPY[language];
  const svgRef = useRef<SVGSVGElement | null>(null);
  const tlRef = useRef<ReturnType<typeof createTimeline> | null>(null);
  const hasAutoPlayedRef = useRef(false);

  const [phase, setPhase] = useState<0 | 1 | 2 | 3>(0);
  const [litIdx, setLitIdx] = useState<number | null>(null);
  const [hubPulse, setHubPulse] = useState(false);

  const runTrace = useCallback((onlyOutcomeIdx?: number) => {
    const el = svgRef.current;
    if (!el) return;

    tlRef.current?.revert();

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase(3);
      setLitIdx(onlyOutcomeIdx ?? 0);
      return;
    }

    const inBead = el.querySelector<SVGCircleElement>(".sig-bead-in");
    const outBeads = Array.from(el.querySelectorAll<SVGCircleElement>(".sig-bead-out"));
    const inPath = el.querySelector<SVGPathElement>(".sig-path-in");
    const outPaths = Array.from(el.querySelectorAll<SVGPathElement>(".sig-path-out"));
    const hubRing = el.querySelector<SVGCircleElement>(".sig-hub-ring");

    if (!inBead || !inPath || !hubRing || outPaths.length !== 4) return;

    setPhase(1);
    setLitIdx(null);
    setHubPulse(false);

    const inMotion = svg.createMotionPath(inPath);
    const targetsToFire =
      onlyOutcomeIdx !== undefined ? [onlyOutcomeIdx] : [0, 1, 2, 3];

    const tl = createTimeline({
      onComplete: () => {
        setPhase(3);
        if (onlyOutcomeIdx !== undefined) setLitIdx(onlyOutcomeIdx);
        else setLitIdx(-1); // all lit
      },
    });

    // Reset bead opacities cleanly
    inBead.style.opacity = "0";
    outBeads.forEach((b) => {
      b.style.opacity = "0";
    });
    hubRing.style.opacity = "0";

    tl.add(inBead, {
      ...inMotion,
      opacity: [
        { to: 1, duration: 80 },
        { to: 1, duration: 420 },
        { to: 0, duration: 100 },
      ],
      duration: 600,
      ease: "inOutCubic",
    })
      .add(hubRing, {
        r: [18, 42],
        opacity: [0.85, 0],
        strokeWidth: [3, 0.8],
        duration: 520,
        ease: "outExpo",
        onBegin: () => {
          setPhase(2);
          setHubPulse(true);
        },
        onComplete: () => setHubPulse(false),
      }, "-=100");

    targetsToFire.forEach((idx, i) => {
      const bead = outBeads[idx];
      const path = outPaths[idx];
      if (!bead || !path) return;
      const motion = svg.createMotionPath(path);
      tl.add(
        bead,
        {
          ...motion,
          opacity: [
            { to: 1, duration: 70 },
            { to: 1, duration: 480 },
            { to: 0, duration: 100 },
          ],
          duration: 650,
          ease: "outCubic",
          onBegin: () => {
            if (onlyOutcomeIdx !== undefined) setLitIdx(idx);
          },
        },
        i === 0 ? "-=300" : "-=560",
      );
    });

    tlRef.current = tl;
  }, []);

  // Draw tracks once active, and replay trace cleanly whenever scrolled back into view
  useEffect(() => {
    const el = svgRef.current;
    if (!el || !active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLitIdx(-1);
      setPhase(3);
      return;
    }

    const lines = el.querySelectorAll(".sig-draw");
    const drawAnim = animate(svg.createDrawable(lines), {
      draw: ["0 0", "0 1"],
      duration: 900,
      delay: stagger(80),
      ease: "outCubic",
      onComplete: () => {
        if (!hasAutoPlayedRef.current) {
          hasAutoPlayedRef.current = true;
          runTrace();
        }
      },
    });

    const card = el.closest(".signal-map-card") ?? el;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && hasAutoPlayedRef.current) {
          runTrace();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(card);

    return () => {
      io.disconnect();
      drawAnim.revert();
      tlRef.current?.revert();
    };
  }, [active, runTrace]);

  return (
    <div className="signal-map-shell">
      <div className="signal-map-card">
        <div className="signal-map-top">
          <div className="signal-phase-text" role="status" aria-live="polite">
            <span className={`signal-dot ${phase === 2 ? "hot" : ""}`} aria-hidden="true" />
            <span>{c.phases[phase]}</span>
          </div>
          <button
            type="button"
            className="signal-trace-btn"
            onClick={() => runTrace()}
          >
            <Play size={13} fill="currentColor" />
            <span>{c.traceBtn}</span>
          </button>
        </div>

        <div className="signal-stage">
          {/* Pure SVG routing paths + animated beads */}
          <svg
            ref={svgRef}
            viewBox="0 0 340 240"
            className="signal-svg"
            aria-hidden="true"
          >
            {/* Base quiet guide tracks */}
            <path d={INPUT_PATH} fill="none" stroke="#111111" strokeOpacity="0.14" strokeWidth="1.6" strokeDasharray="3 5" />
            {OUTCOME_PATHS.map((d, i) => (
              <path
                key={`base-${i}`}
                d={d}
                fill="none"
                stroke="#111111"
                strokeOpacity="0.12"
                strokeWidth="1.4"
                strokeDasharray="3 5"
              />
            ))}

            {/* Animated drawn tracks */}
            <path className="sig-draw sig-path-in" d={INPUT_PATH} fill="none" stroke="#0a0a0a" strokeWidth="2.2" strokeLinecap="round" />
            {OUTCOME_PATHS.map((d, i) => {
              const hot = litIdx === -1 || litIdx === i;
              return (
                <path
                  key={`draw-${i}`}
                  className="sig-draw sig-path-out"
                  d={d}
                  fill="none"
                  stroke={hot ? "#b15f2c" : "#111111"}
                  strokeOpacity={hot ? 0.92 : 0.35}
                  strokeWidth={hot ? 2.1 : 1.6}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Expanding ripple from center hub */}
            <circle
              className="sig-hub-ring"
              cx="166"
              cy="120"
              r="18"
              fill="none"
              stroke="#b15f2c"
              strokeWidth="2.5"
              opacity="0"
            />

            {/* Endpoint anchor dots */}
            <circle cx="32" cy="120" r="4" fill="#0a0a0a" />
            {[30, 90, 150, 210].map((cy, i) => (
              <circle
                key={`end-${i}`}
                cx="314"
                cy={cy}
                r="4"
                fill={litIdx === -1 || litIdx === i ? "#b15f2c" : "#0a0a0a"}
              />
            ))}

            {/* Traveling signal beads */}
            <circle className="sig-bead-in" cx="0" cy="0" r="6" fill="#b15f2c" stroke="#ffffff" strokeWidth="2" opacity="0" />
            {OUTCOME_PATHS.map((_, i) => (
              <circle
                key={`bead-${i}`}
                className="sig-bead-out"
                cx="0"
                cy="0"
                r="5.5"
                fill={i % 2 === 0 ? "#b15f2c" : "#0a0a0a"}
                stroke="#ffffff"
                strokeWidth="2"
                opacity="0"
              />
            ))}
          </svg>

          {/* Crisp HTML overlay labels for native Bengali / Hindi / English text */}
          <div className="signal-node-left">
            <span className="signal-icon-pill dark" aria-hidden="true">
              <Mic size={16} strokeWidth={2.3} />
            </span>
            <strong>{c.voiceLabel}</strong>
            <small>{c.voiceSub}</small>
          </div>

          <button
            type="button"
            className={`signal-node-hub ${hubPulse ? "active" : ""}`}
            onClick={() => runTrace()}
            aria-label={c.hubLabel}
          >
            <ShieldCheck size={19} strokeWidth={2.3} />
            <strong>{c.hubLabel}</strong>
            <small>{c.hubSub}</small>
          </button>

          <div className="signal-outcomes">
            {c.outcomes.map((item, idx) => {
              const hot = litIdx === -1 || litIdx === idx;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`signal-out-chip ${hot ? "hot" : ""}`}
                  onClick={() => runTrace(idx)}
                  onPointerEnter={() => setLitIdx(idx)}
                >
                  <strong>{item.title}</strong>
                  <small>{item.sub}</small>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <p className="signal-scope-note">{c.note}</p>
    </div>
  );
}
