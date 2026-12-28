import React from "react";

interface LogoProps {
  size?: number;
  dark?: boolean;
  subtitle?: string;
}

export function DineFastLogo({ size = 42, dark = false, subtitle }: LogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        style={{ width: size, height: size }}
        className="rounded-2xl bg-gradient-to-br from-[#18181B] to-[#3F3F46] flex items-center justify-center shadow-md ring-2 ring-[#FACC15]/70 shrink-0"
      >
        <svg viewBox="0 0 64 64" className="w-[70%] h-[70%]" fill="none">
          {/* Speed motion lines */}
          <path d="M8 24h7M6 32h9M10 40h5" stroke="#FACC15" strokeWidth="3.2" strokeLinecap="round" />
          {/* Stylized D + Cloche Dome + Fork */}
          <path
            d="M21 15h14c12.5 0 21 7.6 21 17s-8.5 17-21 17H21V15z"
            fill="#FACC15"
          />
          <path
            d="M31 23v18M36 23v7.5c0 2.6-2.2 4.5-5 4.5s-5-1.9-5-4.5V23"
            stroke="#18181B"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M44 23l-3.5 9.5h4.2L41.5 41"
            stroke="#18181B"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="leading-none">
        <div
          className={`text-lg sm:text-xl font-black tracking-tight ${
            dark ? "text-white" : "text-[#18181B]"
          }`}
        >
          DINE{" "}
          <span
            className={
              dark
                ? "text-[#FACC15]"
                : "bg-[#18181B] text-[#FACC15] px-1.5 py-0.5 rounded-md text-base sm:text-lg"
            }
          >
            FAST
          </span>
        </div>
        {subtitle && (
          <div
            className={`text-[10px] font-bold tracking-wider uppercase mt-0.5 ${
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
