import React from "react";

interface LogoProps {
  size?: number;
  dark?: boolean;
  subtitle?: string;
}

export function DineFastLogo({ size = 44, dark = false, subtitle }: LogoProps) {
  return (
    <div className="inline-flex items-center gap-3 select-none group">
      <div
        style={{ width: size, height: size }}
        className="relative rounded-[1.05rem] bg-gradient-to-br from-[#0F0F12] via-[#27272A] to-[#18181B] flex items-center justify-center shadow-[0_8px_24px_-6px_rgba(24,24,27,0.55)] ring-2 ring-[#FACC15] shrink-0 overflow-hidden"
      >
        {/* Top glossy sheen */}
        <div className="absolute -top-3 -left-3 h-10 w-10 rounded-full bg-yellow-300/25 blur-md" />
        <svg viewBox="0 0 64 64" className="w-[78%] h-[78%] relative z-10" fill="none">
          <defs>
            <linearGradient id="dfGold" x1="12" y1="14" x2="52" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FEF08A" />
              <stop offset="0.5" stopColor="#FACC15" />
              <stop offset="1" stopColor="#CA8A04" />
            </linearGradient>
            <linearGradient id="dfMetal" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FAFAFA" />
              <stop offset="1" stopColor="#A1A1AA" />
            </linearGradient>
          </defs>
          {/* Speed lines */}
          <path d="M5 27h8M4 34h10M7 41h6" stroke="url(#dfMetal)" strokeWidth="2.8" strokeLinecap="round" opacity="0.85" />
          {/* Platter rim */}
          <path d="M13 45.5h40" stroke="url(#dfGold)" strokeWidth="4.2" strokeLinecap="round" />
          {/* Crown handle */}
          <circle cx="34" cy="15.5" r="3.6" fill="url(#dfGold)" />
          {/* Glossy cloche dome */}
          <path
            d="M17.5 41.5c0-11 7.4-20 16.5-20s16.5 9 16.5 20H17.5z"
            fill="url(#dfGold)"
          />
          {/* Dome specular highlight */}
          <path
            d="M23 33c1.5-4.5 4.8-7.5 8.5-8.5"
            stroke="#FFFBEB"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* Precision Fork + Lightning Speed Cutout */}
          <path
            d="M29.5 28.5v13M34 28.5v6c0 2-2 3.4-4.5 3.4M39 28.5l-3.2 6.8h4L37 41.5"
            stroke="#18181B"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="leading-none">
        <div
          className={`text-lg sm:text-[1.35rem] font-black tracking-tight flex items-center gap-1.5 ${
            dark ? "text-white" : "text-[#18181B]"
          }`}
        >
          <span className="italic">DINE</span>
          <span className="relative overflow-hidden bg-gradient-to-r from-[#FACC15] to-[#EAB308] text-[#18181B] px-2 py-0.5 rounded-lg text-[0.95rem] sm:text-lg italic shadow-sm ring-1 ring-black/10">
            FAST
          </span>
        </div>
        {subtitle && (
          <div
            className={`text-[9.5px] font-extrabold tracking-[0.2em] uppercase mt-1 ${
              dark ? "text-zinc-300" : "text-zinc-700"
            }`}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
