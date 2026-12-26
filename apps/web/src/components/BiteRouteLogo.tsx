import React from "react";

interface BiteRouteLogoProps {
  size?: number;
  inverted?: boolean;
  showText?: boolean;
  subtitle?: string;
}

export function BiteRouteLogo({
  size = 38,
  inverted = false,
  showText = true,
  subtitle,
}: BiteRouteLogoProps) {
  const badgeFill = inverted ? "#FFFFFF" : "#374151";
  const iconFill = inverted ? "#1F2937" : "#FFFFFF";
  const titleColor = inverted ? "text-white" : "text-zinc-900";
  const subColor = inverted ? "text-zinc-300" : "text-zinc-500";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="48" height="48" rx="12" fill={badgeFill} />
        {/* Stylized 'B' with negative-space fork stem */}
        <path
          d="M14 11C14 9.89543 14.8954 9 16 9H25.5C30.7467 9 34.5 12.2 34.5 16.8C34.5 19.7 33 21.9 30.6 23.1C33.8 24.3 36 27 36 30.8C36 35.9 31.8 39 25.8 39H16C14.8954 39 14 38.1046 14 37V11Z"
          fill={iconFill}
        />
        {/* Fork cutout on the left spine */}
        <rect x="19" y="14" width="2" height="20" rx="1" fill={badgeFill} />
        <rect x="16.8" y="14" width="1.4" height="7" rx="0.7" fill={badgeFill} />
        <rect x="21.8" y="14" width="1.4" height="7" rx="0.7" fill={badgeFill} />
        <path d="M16.8 20.5C16.8 22.8 23.2 22.8 23.2 20.5" stroke={badgeFill} strokeWidth="1.5" />
        {/* Upper & lower bowl cutouts */}
        <rect x="25.5" y="14.5" width="4.5" height="6.2" rx="3" fill={badgeFill} />
        <rect x="25.5" y="26.3" width="5.5" height="7.2" rx="3.4" fill={badgeFill} />
      </svg>
      {showText && (
        <span className="leading-tight">
          <span className={`block font-extrabold tracking-tight text-lg ${titleColor}`}>
            BiteRoute
          </span>
          {subtitle && (
            <span className={`block text-[10px] font-medium tracking-wide ${subColor}`}>
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
