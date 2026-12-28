import React, { useEffect, useState } from "react";
import { DineFastLogo } from "./DineFastLogo";

const SCENE_IDS = ["wok", "burger", "dal", "tiramisu"] as const;
const EMBERS = [
  { left: "12%", delay: "0s", dur: "3.1s", size: "h-1.5 w-1.5" },
  { left: "26%", delay: "0.7s", dur: "2.8s", size: "h-2 w-2" },
  { left: "44%", delay: "1.2s", dur: "3.5s", size: "h-1.5 w-1.5" },
  { left: "61%", delay: "0.3s", dur: "3.0s", size: "h-2 w-2" },
  { left: "78%", delay: "1.5s", dur: "2.7s", size: "h-1.5 w-1.5" },
  { left: "89%", delay: "0.9s", dur: "3.3s", size: "h-2 w-2" },
];

export function SplashScreen() {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [hidden, setHidden] = useState(false);

  const dismiss = () => {
    setExiting(true);
    window.setTimeout(() => setHidden(true), 420);
  };

  useEffect(() => {
    const interval = window.setInterval(() => {
      setSceneIdx((prev) => (prev + 1) % SCENE_IDS.length);
    }, 2800);
    return () => window.clearInterval(interval);
  }, []);

  if (hidden) return null;
  const active = SCENE_IDS[sceneIdx];

  return (
    <div
      className={`fixed inset-0 z-[9999] overflow-hidden bg-[#0E0F13] text-white transition-all duration-500 ${
        exiting ? "opacity-0 scale-105 pointer-events-none" : "opacity-100 scale-100"
      }`}
    >
      {/* Full-Bleed Looping Motion Food Backdrop (Ken Burns Video Effect) */}
      <img
        src="/hero-left.jpg"
        alt=""
        onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
          sceneIdx % 2 === 0 ? "opacity-35 df-kenburns-a" : "opacity-0"
        }`}
      />
      <img
        src="/hero-right.jpg"
        alt=""
        onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
          sceneIdx % 2 === 1 ? "opacity-35 df-kenburns-b" : "opacity-0"
        }`}
      />
      {/* Cinematic Charcoal Grey Vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(24,24,27,0.45)_0%,rgba(9,9,11,0.9)_78%)]" />
      <div className="df-spot-sweep pointer-events-none absolute -inset-y-24 w-56 bg-gradient-to-r from-transparent via-[#FACC15]/25 to-transparent blur-2xl" />

      {/* Floating Golden Kitchen Embers */}
      {EMBERS.map((e) => (
        <span
          key={e.left}
          style={{ left: e.left, "--delay": e.delay, "--dur": e.dur } as React.CSSProperties}
          className={`df-ember pointer-events-none absolute bottom-12 rounded-full bg-[#FACC15] blur-[1px] ${e.size}`}
        />
      ))}

      {/* Main Content Stack */}
      <div className="relative z-10 h-[100dvh] w-full flex flex-col items-center justify-between safe-pt safe-pb py-6 sm:py-10 px-5">
        {/* Top Glass Brand Header */}
        <div className="px-4 py-2 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 shadow-xl">
          <DineFastLogo dark size={40} subtitle="Food at Your Doorstep" />
        </div>

        {/* Frameless Open-Air Animated Cooking Showcase (Zero Box!) */}
        <div className="flex flex-col items-center space-y-5 w-full max-w-xl">
          <div
            key={active}
            className="df-stage-in relative h-60 sm:h-72 w-full max-w-md flex items-center justify-center drop-shadow-[0_24px_45px_rgba(0,0,0,0.85)]"
          >
            {/* Soft Open Yellow Halo (no border, no box) */}
            <div className="pointer-events-none absolute h-52 w-52 rounded-full bg-[#FACC15]/15 blur-3xl" />

            {active === "wok" && (
              <svg viewBox="0 0 300 210" className="w-full h-full overflow-visible relative z-10">
                <defs>
                  <linearGradient id="wokBody" x1="60" y1="120" x2="210" y2="178" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#3F3F46" />
                    <stop offset="0.5" stopColor="#18181B" />
                    <stop offset="1" stopColor="#09090B" />
                  </linearGradient>
                  <linearGradient id="noodleGold" x1="90" y1="60" x2="175" y2="115" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#FEF08A" />
                    <stop offset="0.6" stopColor="#FACC15" />
                    <stop offset="1" stopColor="#D97706" />
                  </linearGradient>
                </defs>
                {/* Hot flames beneath wok */}
                <path d="M108 176 Q116 154 124 176 Q134 148 144 176 Q154 156 162 176" fill="#F97316" className="df-flame" />
                <path d="M118 176 Q126 160 134 176 Q142 158 152 176" fill="#FACC15" className="df-flame" style={{ animationDelay: "0.2s" }} />
                {/* Curling steam */}
                <circle cx="112" cy="48" r="12" fill="#FFFFFF" opacity="0.22" className="df-steam" />
                <circle cx="156" cy="36" r="15" fill="#FACC15" opacity="0.2" className="df-steam" style={{ "--d": "0.45s" } as React.CSSProperties} />
                {/* Tossing golden noodles + fresh veggies */}
                <g className="df-noodle-toss">
                  <path d="M84 106 C98 62, 130 56, 152 94 S184 104, 174 66" stroke="url(#noodleGold)" strokeWidth="7" strokeLinecap="round" fill="none" />
                  <path d="M96 116 C114 76, 144 68, 164 102" stroke="#FDE047" strokeWidth="5.5" strokeLinecap="round" fill="none" />
                  <path d="M114 96 C128 60, 156 58, 176 90" stroke="#F59E0B" strokeWidth="4.5" strokeLinecap="round" fill="none" />
                  <rect x="118" y="70" width="12" height="4.5" rx="2" fill="#22C55E" transform="rotate(-18 118 70)" />
                  <rect x="148" y="84" width="12" height="4.5" rx="2" fill="#EF4444" transform="rotate(24 148 84)" />
                  <circle cx="136" cy="100" r="3.5" fill="#FEF08A" />
                </g>
                {/* Brushed iron wok */}
                <g className="df-wok-tilt">
                  <path d="M64 128 C72 178, 200 178, 208 128 Z" fill="url(#wokBody)" stroke="#71717A" strokeWidth="3.5" />
                  <path d="M206 134 L264 112" stroke="#52525B" strokeWidth="11" strokeLinecap="round" />
                  <path d="M84 132 H188" stroke="#FACC15" strokeWidth="2.8" strokeOpacity="0.45" strokeLinecap="round" />
                </g>
              </svg>
            )}

            {active === "burger" && (
              <svg viewBox="0 0 300 210" className="w-full h-full overflow-visible relative z-10">
                <defs>
                  <linearGradient id="bunTop" x1="150" y1="42" x2="150" y2="94" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#FBBF24" />
                    <stop offset="1" stopColor="#B45309" />
                  </linearGradient>
                  <linearGradient id="pattyGrad" x1="80" y1="115" x2="220" y2="142" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#7C2D12" />
                    <stop offset="1" stopColor="#451A03" />
                  </linearGradient>
                </defs>
                {/* Plate shadow */}
                <ellipse cx="150" cy="176" rx="88" ry="11" fill="#09090B" opacity="0.7" />
                {/* Bottom bun */}
                <g className="df-layer-drop" style={{ "--d": "0.05s" } as React.CSSProperties}>
                  <rect x="86" y="144" width="128" height="25" rx="12" fill="#D97706" stroke="#92400E" strokeWidth="2" />
                </g>
                {/* Juicy patty */}
                <g className="df-layer-drop" style={{ "--d": "0.22s" } as React.CSSProperties}>
                  <rect x="80" y="120" width="140" height="25" rx="11" fill="url(#pattyGrad)" />
                </g>
                {/* Glossy melting cheddar */}
                <g className="df-layer-drop" style={{ "--d": "0.38s" } as React.CSSProperties}>
                  <path d="M82 118 H218 L206 132 L188 122 L170 136 L148 122 L126 134 L104 122 Z" fill="#FACC15" />
                </g>
                {/* Crisp lettuce & tomato */}
                <g className="df-layer-drop" style={{ "--d": "0.52s" } as React.CSSProperties}>
                  <path d="M82 110 Q100 99 118 110 T154 110 T190 110 T218 110" stroke="#22C55E" strokeWidth="10" strokeLinecap="round" fill="none" />
                  <rect x="94" y="95" width="112" height="10" rx="5" fill="#EF4444" />
                </g>
                {/* Glossy brioche bun + sesame */}
                <g className="df-layer-drop" style={{ "--d": "0.68s" } as React.CSSProperties}>
                  <path d="M86 93 C86 42, 214 42, 214 93 Z" fill="url(#bunTop)" />
                  <path d="M108 62 C118 52, 134 49, 146 50" stroke="#FEF3C7" strokeWidth="3.5" strokeLinecap="round" opacity="0.45" fill="none" />
                  <circle cx="126" cy="64" r="3" fill="#FEF3C7" />
                  <circle cx="152" cy="56" r="3.2" fill="#FEF3C7" />
                  <circle cx="178" cy="66" r="3" fill="#FEF3C7" />
                  <circle cx="140" cy="76" r="2.6" fill="#FEF3C7" />
                  <circle cx="164" cy="78" r="2.6" fill="#FEF3C7" />
                </g>
              </svg>
            )}

            {active === "dal" && (
              <svg viewBox="0 0 300 210" className="w-full h-full overflow-visible relative z-10">
                <defs>
                  <linearGradient id="copper" x1="70" y1="112" x2="230" y2="178" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#F59E0B" />
                    <stop offset="0.5" stopColor="#B45309" />
                    <stop offset="1" stopColor="#78350F" />
                  </linearGradient>
                </defs>
                {/* Steam */}
                <circle cx="126" cy="58" r="12" fill="#FFFFFF" opacity="0.24" className="df-steam" />
                <circle cx="172" cy="48" r="15" fill="#FACC15" opacity="0.2" className="df-steam" style={{ "--d": "0.45s" } as React.CSSProperties} />
                {/* Ladle pouring golden ghee tadka */}
                <path d="M178 36 L248 16" stroke="#A1A1AA" strokeWidth="6" strokeLinecap="round" />
                <ellipse cx="170" cy="38" rx="19" ry="8.5" fill="#52525B" stroke="#A1A1AA" strokeWidth="1.5" />
                <rect x="165" y="43" width="9" height="72" rx="4.5" fill="#FACC15" className="df-pour-stream" />
                {/* Plate shadow */}
                <ellipse cx="150" cy="178" rx="80" ry="10" fill="#09090B" opacity="0.7" />
                {/* Hammered copper handi */}
                <path d="M74 114 C72 178, 228 178, 226 114 Z" fill="url(#copper)" stroke="#FDE047" strokeWidth="2.5" strokeOpacity="0.6" />
                <ellipse cx="150" cy="114" rx="76" ry="19" fill="#D97706" stroke="#78350F" strokeWidth="4" />
                <ellipse cx="150" cy="114" rx="62" ry="12" fill="#FACC15" />
                <path d="M124 114 Q138 106 154 116" stroke="#DC2626" strokeWidth="4.2" strokeLinecap="round" fill="none" />
                <circle cx="168" cy="111" r="3.2" fill="#16A34A" />
                <circle cx="136" cy="116" r="2.6" fill="#78350F" />
              </svg>
            )}

            {active === "tiramisu" && (
              <svg viewBox="0 0 300 210" className="w-full h-full overflow-visible relative z-10">
                {[98, 120, 144, 168, 192, 134, 158, 182].map((cx, i) => (
                  <circle
                    key={cx}
                    cx={cx}
                    cy="52"
                    r={i % 2 === 0 ? 3.8 : 2.5}
                    fill={i % 3 === 0 ? "#FACC15" : "#A16207"}
                    className="df-cocoa-dot"
                    style={{ "--d": `${i * 0.16}s` } as React.CSSProperties}
                  />
                ))}
                {/* Dark slate plate with rim sheen */}
                <ellipse cx="150" cy="168" rx="98" ry="15" fill="#27272A" stroke="#52525B" strokeWidth="2" />
                {/* Layered tiramisu */}
                <rect x="92" y="136" width="116" height="24" rx="4" fill="#451A03" />
                <rect x="92" y="117" width="116" height="19" rx="4" fill="#FEF3C7" />
                <rect x="92" y="98" width="116" height="19" rx="4" fill="#5C2D0C" />
                <rect x="92" y="81" width="116" height="17" rx="4" fill="#FFFBEB" />
                <rect x="89" y="75" width="122" height="8" rx="4" fill="#78350F" />
                {/* Cream dollops + gold dust pearl */}
                <circle cx="116" cy="69" r="9" fill="#FEF9C3" />
                <circle cx="150" cy="67" r="10.5" fill="#FEF9C3" />
                <circle cx="184" cy="69" r="9" fill="#FEF9C3" />
                <circle cx="150" cy="56" r="3.5" fill="#FACC15" />
              </svg>
            )}
          </div>

          <div className="text-center space-y-2">
            <h1 className="text-3xl sm:text-5xl font-black leading-tight tracking-tight">
              Crave It. Tap It. <span className="text-[#FACC15]">Eat It.</span>
            </h1>
            <p className="text-xs sm:text-base text-zinc-300 font-medium">
              Restaurants • Cafes • Hotels • Mess &amp; Tiffins
            </p>
          </div>

          {/* Shimmering CTA Button */}
          <button
            onClick={dismiss}
            className="relative overflow-hidden px-9 py-4 rounded-2xl bg-gradient-to-r from-[#FACC15] to-[#EAB308] text-[#18181B] font-black text-base shadow-[0_12px_36px_-8px_rgba(250,204,21,0.65)] hover:scale-105 transition"
          >
            <span className="df-shimmer pointer-events-none absolute inset-y-0 w-16 bg-white/50 blur-sm" />
            <span className="relative z-10">Order Now →</span>
          </button>
        </div>

        {/* Bottom Progress Bars + Mobile Hint */}
        <div className="flex flex-col items-center gap-3 w-full max-w-xs">
          <div className="flex gap-2 w-full">
            {SCENE_IDS.map((id, idx) => (
              <button
                key={id}
                onClick={() => setSceneIdx(idx)}
                aria-label={`Scene ${idx + 1}`}
                className="flex-1 h-1.5 rounded-full bg-white/20 overflow-hidden"
              >
                {idx === sceneIdx && <span key={sceneIdx} className="df-bar-fill block h-full bg-[#FACC15]" />}
                {idx < sceneIdx && <span className="block h-full w-full bg-[#FACC15]/70" />}
              </button>
            ))}
          </div>
          <span className="text-[10px] tracking-[0.18em] uppercase text-zinc-400">
            Ready for iOS, Android &amp; Desktop
          </span>
        </div>
      </div>
    </div>
  );
}
