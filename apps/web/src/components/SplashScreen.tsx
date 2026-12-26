"use client";

import React, { useEffect, useState } from "react";

const SESSION_KEY = "biteroute_splash_seen";

export function SplashScreen() {
  const [phase, setPhase] = useState<"HIDDEN" | "PLAYING" | "LEAVING">("HIDDEN");

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY) === "1") {
        return;
      }
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }

    setPhase("PLAYING");
    const leaveTimer = setTimeout(() => setPhase("LEAVING"), 1650);
    const doneTimer = setTimeout(() => setPhase("HIDDEN"), 2150);

    return () => {
      clearTimeout(leaveTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  if (phase === "HIDDEN") return null;

  return (
    <div
      onClick={() => setPhase("HIDDEN")}
      role="status"
      aria-label="Loading BiteRoute"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#18181B] text-white cursor-pointer select-none transition-all duration-500 ${
        phase === "LEAVING" ? "opacity-0 scale-105 pointer-events-none" : "opacity-100 scale-100"
      }`}
    >
      <div className="relative flex flex-col items-center">
        {/* Expanding pulse ring behind Fork-in-B badge */}
        <span className="br-ripple absolute top-0 h-24 w-24 rounded-3xl border border-zinc-400/50" />
        <span className="br-ripple-delay absolute top-0 h-24 w-24 rounded-3xl border border-zinc-500/30" />

        {/* Animated BiteRoute Fork-in-B Logo */}
        <div className="br-pop relative z-10 h-24 w-24 rounded-3xl bg-zinc-100 shadow-2xl flex items-center justify-center">
          <svg
            width="64"
            height="64"
            viewBox="0 0 48 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M14 11C14 9.89543 14.8954 9 16 9H25.5C30.7467 9 34.5 12.2 34.5 16.8C34.5 19.7 33 21.9 30.6 23.1C33.8 24.3 36 27 36 30.8C36 35.9 31.8 39 25.8 39H16C14.8954 39 14 38.1046 14 37V11Z"
              fill="#18181B"
            />
            <rect x="19" y="14" width="2" height="20" rx="1" fill="#F4F4F5" />
            <rect x="16.8" y="14" width="1.4" height="7" rx="0.7" fill="#F4F4F5" />
            <rect x="21.8" y="14" width="1.4" height="7" rx="0.7" fill="#F4F4F5" />
            <path
              d="M16.8 20.5C16.8 22.8 23.2 22.8 23.2 20.5"
              stroke="#F4F4F5"
              strokeWidth="1.5"
            />
            <rect x="25.5" y="14.5" width="4.5" height="6.2" rx="3" fill="#F4F4F5" />
            <rect x="25.5" y="26.3" width="5.5" height="7.2" rx="3.4" fill="#F4F4F5" />
          </svg>
        </div>

        {/* Brand Name Reveal */}
        <div className="br-slide-up mt-6 text-center">
          <div className="text-4xl md:text-5xl font-extrabold tracking-tight text-white">
            Bite<span className="text-zinc-400">Route</span>
          </div>
          <p className="mt-2 text-xs font-medium tracking-[0.26em] uppercase text-zinc-400">
            Order • Enjoy • Repeat
          </p>
        </div>

        {/* Animated Delivery Route Line */}
        <div className="br-slide-up-delay mt-8 w-44 h-1 rounded-full bg-zinc-800 relative overflow-hidden">
          <span className="br-route-runner absolute inset-y-0 left-0 w-16 rounded-full bg-gradient-to-r from-zinc-500 via-white to-zinc-500" />
        </div>
      </div>

      <span className="absolute bottom-8 text-[11px] text-zinc-500 tracking-wide">
        Indore • Local Food &amp; Daily Tiffins
      </span>
    </div>
  );
}
