import { useEffect, useState } from "react";

interface SplashProps {
  subtitle: string;
}

export function SplashScreen({ subtitle }: SplashProps) {
  const [fading, setFading] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 1550);
    const hideTimer = window.setTimeout(() => setHidden(true), 1950);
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
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#431407] text-white cursor-pointer transition-opacity duration-300 ${
        fading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="df-logo-pop h-24 w-24 rounded-3xl bg-gradient-to-br from-[#FC8019] to-[#EA580C] flex items-center justify-center shadow-2xl shadow-orange-600/40">
        <svg viewBox="0 0 64 64" className="h-14 w-14" fill="none">
          <path d="M16 14h15c11 0 19 8 19 18s-8 18-19 18H16V14z" fill="white" />
          <path d="M26 23v18M31 23v9c0 2.5-2.2 4.5-5 4.5s-5-2-5-4.5v-9M39 23v18M39 23c3.5 0 5.5 3.5 5.5 9h-5.5" stroke="#EA580C" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="df-fade-up mt-6 text-center space-y-1.5">
        <h1 className="text-4xl font-black tracking-tight">
          DINE <span className="text-[#FC8019]">FAST</span>
        </h1>
        <p className="text-xs font-semibold tracking-widest uppercase text-orange-200">
          {subtitle}
        </p>
        <p className="text-[11px] text-slate-400">Food at Your Doorstep • Indore</p>
      </div>
      <div className="mt-8 w-44 h-1.5 rounded-full bg-white/15 overflow-hidden">
        <div className="df-progress-fill h-full rounded-full bg-gradient-to-r from-[#FC8019] to-amber-300" />
      </div>
      <span className="mt-4 text-[10px] text-slate-400">Tap anywhere to skip</span>
    </div>
  );
}
