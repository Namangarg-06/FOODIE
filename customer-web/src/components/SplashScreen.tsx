import { useEffect, useState } from "react";

export function SplashScreen() {
  const [fading, setFading] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 1750);
    const hideTimer = window.setTimeout(() => setHidden(true), 2150);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (hidden) return null;

  return (
    <div
      onClick={() => {
        setFading(true);
        window.setTimeout(() => setHidden(true), 220);
      }}
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gradient-to-br from-[#18181B] via-[#27272A] to-[#3F3F46] text-white cursor-pointer transition-opacity duration-400 px-6 ${
        fading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Animated Yellow Aura Rings */}
      <div className="relative flex items-center justify-center">
        <span className="df-ring-pulse absolute h-32 w-32 rounded-[2.2rem] border-2 border-[#FACC15]/50" />
        <div className="df-logo-pop h-24 w-24 sm:h-28 sm:w-28 rounded-3xl bg-gradient-to-br from-[#FACC15] to-[#EAB308] flex items-center justify-center shadow-2xl shadow-yellow-400/35 ring-4 ring-white/10">
          <svg viewBox="0 0 64 64" className="h-16 w-16 sm:h-20 sm:w-20" fill="none">
            <path d="M8 24h7M6 32h9M10 40h5" stroke="#18181B" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M21 15h14c12.5 0 21 7.6 21 17s-8.5 17-21 17H21V15z" fill="#18181B" />
            <path d="M31 23v18M36 23v7.5c0 2.6-2.2 4.5-5 4.5s-5-1.9-5-4.5V23" stroke="#FACC15" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M44 23l-3.5 9.5h4.2L41.5 41" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>

      <div className="df-fade-up mt-7 text-center space-y-2">
        <h1 className="text-4xl sm:text-5xl font-black tracking-tight">
          DINE <span className="text-[#FACC15]">FAST</span>
        </h1>
        <p className="text-xs sm:text-sm font-bold tracking-[0.22em] uppercase text-yellow-200">
          Food at Your Doorstep.
        </p>
        <p className="text-[11px] text-zinc-400">
          Restaurants • Cafes • Hotels • Dineout • Mess &amp; Tiffins
        </p>
      </div>

      <div className="mt-9 w-52 h-1.5 rounded-full bg-zinc-700 overflow-hidden">
        <div className="df-progress-fill h-full rounded-full bg-gradient-to-r from-[#FACC15] via-yellow-300 to-zinc-200" />
      </div>
      <span className="mt-4 text-[10px] tracking-wide text-zinc-400">Tap anywhere to skip</span>
    </div>
  );
}
