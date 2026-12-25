export function FluidBackdrop() {
  return (
    <div className="fluid-canvas" aria-hidden="true">
      {/* Rich glowing color orbs */}
      <div className="orb orb-coral" />
      <div className="orb orb-peri" />
      <div className="orb orb-mint" />
      <div className="orb orb-lilac" />
      <div className="orb orb-gold" />

      {/* Decorative bright geometric accents behind content */}
      <svg
        className="bg-decor"
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Top-right sweeping confetti arc */}
        <path
          d="M980 -40 C 1100 180, 1260 120, 1480 260"
          stroke="#7288FF"
          strokeWidth="18"
          strokeLinecap="round"
          strokeOpacity="0.28"
        />
        <path
          d="M1010 -60 C 1140 160, 1300 95, 1500 225"
          stroke="#FFE14D"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="16 20"
          strokeOpacity="0.65"
        />

        {/* Bottom-left sweeping mint ribbon */}
        <path
          d="M-60 660 C 140 540, 260 760, 500 930"
          stroke="#2FE8A8"
          strokeWidth="22"
          strokeLinecap="round"
          strokeOpacity="0.28"
        />
        <path
          d="M-40 620 C 160 500, 290 720, 540 910"
          stroke="#FF7A59"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray="12 18"
          strokeOpacity="0.55"
        />

        {/* Outlined geometric rings & stamps */}
        <circle cx="115" cy="185" r="56" stroke="#141622" strokeWidth="3" strokeDasharray="9 10" strokeOpacity="0.16" />
        <circle cx="115" cy="185" r="24" fill="#FFE14D" fillOpacity="0.55" stroke="#141622" strokeWidth="2.5" strokeOpacity="0.22" />

        <circle cx="1325" cy="690" r="78" stroke="#141622" strokeWidth="3" strokeOpacity="0.14" />
        <circle cx="1325" cy="690" r="50" stroke="#FF6BB5" strokeWidth="5" strokeDasharray="14 14" strokeOpacity="0.45" />

        {/* Playful 4-point sparkles */}
        <path d="M240 80 L250 110 L280 120 L250 130 L240 160 L230 130 L200 120 L230 110 Z" fill="#FF7A59" fillOpacity="0.65" stroke="#141622" strokeWidth="2" strokeOpacity="0.3" />
        <path d="M1230 190 L1238 214 L1262 222 L1238 230 L1230 254 L1222 230 L1198 222 L1222 214 Z" fill="#3FD2FF" fillOpacity="0.72" stroke="#141622" strokeWidth="2" strokeOpacity="0.28" />
        <path d="M1110 790 L1117 812 L1139 819 L1117 826 L1110 848 L1103 826 L1081 819 L1103 812 Z" fill="#FFE14D" fillOpacity="0.82" stroke="#141622" strokeWidth="2" strokeOpacity="0.3" />
        <path d="M90 500 L96 518 L114 524 L96 530 L90 548 L84 530 L66 524 L84 518 Z" fill="#C77DFF" fillOpacity="0.65" stroke="#141622" strokeWidth="2" strokeOpacity="0.25" />

        {/* Floating rotated rounded pills & diamonds */}
        <rect x="65" y="760" width="54" height="22" rx="11" transform="rotate(-24 65 760)" fill="#FF6BB5" fillOpacity="0.52" stroke="#141622" strokeWidth="2" strokeOpacity="0.25" />
        <rect x="1340" y="92" width="60" height="24" rx="12" transform="rotate(22 1340 92)" fill="#2FE8A8" fillOpacity="0.6" stroke="#141622" strokeWidth="2" strokeOpacity="0.25" />
        <rect x="1285" y="420" width="28" height="28" rx="6" transform="rotate(45 1285 420)" fill="#FFE14D" fillOpacity="0.68" stroke="#141622" strokeWidth="2" strokeOpacity="0.28" />
        <rect x="165" y="345" width="24" height="24" rx="6" transform="rotate(35 165 345)" fill="#3FD2FF" fillOpacity="0.62" stroke="#141622" strokeWidth="2" strokeOpacity="0.25" />

        {/* Subtle dot clusters */}
        <g fill="#141622" fillOpacity="0.16">
          <circle cx="710" cy="48" r="4" />
          <circle cx="734" cy="48" r="4" />
          <circle cx="758" cy="48" r="4" />
          <circle cx="710" cy="72" r="4" />
          <circle cx="734" cy="72" r="4" />
          <circle cx="758" cy="72" r="4" />
        </g>
        <g fill="#FF7A59" fillOpacity="0.45">
          <circle cx="660" cy="842" r="5" />
          <circle cx="688" cy="842" r="5" />
          <circle cx="716" cy="842" r="5" />
          <circle cx="744" cy="842" r="5" />
        </g>
      </svg>
    </div>
  );
}
