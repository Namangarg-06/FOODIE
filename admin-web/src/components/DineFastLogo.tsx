import React from "react";

interface LogoProps {
  size?: number;
  dark?: boolean;
  subtitle?: string;
}

export function DineFastLogo({ size = 40, dark = false, subtitle }: LogoProps) {
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        style={{ width: size, height: size }}
        className="relative rounded-[1.05rem] bg-gradient-to-br from-[#0F0F12] via-[#27272A] to-[#18181B] flex items-center justify-center shadow-[0_8px_24px_-6px_rgba(24,24,27,0.55)] ring-2 ring-[#FACC15] shrink-0 overflow-hidden"
      >
        <div className="absolute -top-3 -left-3 h-10 w-10 rounded-full bg-yellow-300/25 blur-md" />
        <svg viewBox="0 0 64 64" className="w-[78%] h-[78%] relative z-10" fill="none">
          <defs>
            <linearGradient id="dfGoldA" x1="12" y1="14" x2="52" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FEF08A" />
              <stop offset="0.5" stopColor="#FACC15" />
              <stop offset="1" stopColor="#CA8A04" />
            </linearGradient>
          </defs>
          <path d="M5 27h8M4 34h10M7 41h6" stroke="#E4E4E7" strokeWidth="2.8" strokeLinecap="round" opacity="0.85" />
          <path d="M13 45.5h40" stroke="url(#dfGoldA)" strokeWidth="4.2" strokeLinecap="round" />
          <circle cx="34" cy="15.5" r="3.6" fill="url(#dfGoldA)" />
          <path d="M17.5 41.5c0-11 7.4-20 16.5-20s16.5 9 16.5 20H17.5z" fill="url(#dfGoldA)" />
          <path d="M23 33c1.5-4.5 4.8-7.5 8.5-8.5" stroke="#FFFBEB" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
          <path d="M29.5 28.5v13M34 28.5v6c0 2-2 3.4-4.5 3.4M39 28.5l-3.2 6.8h4L37 41.5" stroke="#18181B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="leading-none">
        <div className={`text-base sm:text-lg font-black tracking-tight flex items-center gap-1.5 ${dark ? "text-white" : "text-[#18181B]"}`}>
          <span className="italic">DINE</span>
          <span className="bg-gradient-to-r from-[#FACC15] to-[#EAB308] text-[#18181B] px-2 py-0.5 rounded-lg text-sm sm:text-base italic shadow-sm">
            FAST
          </span>
        </div>
        {subtitle && (
          <div className={`text-[9.5px] font-extrabold tracking-[0.18em] uppercase mt-1 ${dark ? "text-zinc-300" : "text-zinc-600"}`}>
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
