import type { HairTextureType } from "../types/face";

interface HairTextureSwatchProps {
  id: HairTextureType | "unknown";
  active?: boolean;
  className?: string;
}

/**
 * Lightweight inline SVG close-up swatches showing how each hair texture
 * naturally behaves (0 KB network cost, instant clarity without jargon codes).
 */
export function HairTextureSwatch({
  id,
  active = false,
  className = "w-9 h-7 shrink-0",
}: HairTextureSwatchProps) {
  const stroke = active ? "#0F5C4D" : "#4A4C47";
  const bg = active ? "#FFFFFF" : "#F3F1EC";

  return (
    <svg
      viewBox="0 0 36 28"
      fill="none"
      aria-hidden="true"
      className={`rounded-lg border ${active ? "border-[#0F5C4D]/35" : "border-[#E4E0D8]"} ${className}`}
      style={{ backgroundColor: bg }}
    >
      {id === "spiky_1c" && (
        <g stroke={stroke} strokeWidth="2" strokeLinecap="round">
          <path d="M8 23 L6 7" />
          <path d="M14 23 L13 5" />
          <path d="M20 23 L21 5" />
          <path d="M26 23 L28 7" />
        </g>
      )}
      {id === "straight_1ab" && (
        <g stroke={stroke} strokeWidth="1.9" strokeLinecap="round">
          <path d="M9 5 V23" />
          <path d="M15 5 V23" />
          <path d="M21 5 V23" />
          <path d="M27 5 V23" />
        </g>
      )}
      {id === "wavy_2" && (
        <g stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 5 C6 10, 12 16, 9 23" />
          <path d="M17 5 C14 10, 20 16, 17 23" />
          <path d="M25 5 C22 10, 28 16, 25 23" />
        </g>
      )}
      {id === "loose_curl_3a" && (
        <g stroke={stroke} strokeWidth="1.8" strokeLinecap="round">
          <path d="M11 5 C16 5, 16 11, 11 11 C6 11, 6 17, 11 17 C16 17, 16 23, 11 23" />
          <path d="M23 5 C28 5, 28 11, 23 11 C18 11, 18 17, 23 17 C28 17, 28 23, 23 23" />
        </g>
      )}
      {id === "tight_curl_3bc" && (
        <g stroke={stroke} strokeWidth="1.7" strokeLinecap="round">
          <path d="M9 6 C13 6, 13 10, 9 10 C5 10, 5 14, 9 14 C13 14, 13 18, 9 18 C5 18, 5 22, 9 22" />
          <path d="M18 6 C22 6, 22 10, 18 10 C14 10, 14 14, 18 14 C22 14, 22 18, 18 18 C14 18, 14 22, 18 22" />
          <path d="M27 6 C31 6, 31 10, 27 10 C23 10, 23 14, 27 14 C31 14, 31 18, 27 18 C23 18, 23 22, 27 22" />
        </g>
      )}
      {id === "coily_4" && (
        <g stroke={stroke} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="10" cy="9" r="3.2" />
          <circle cx="18" cy="8" r="3.2" />
          <circle cx="26" cy="10" r="3.2" />
          <circle cx="12" cy="16.5" r="3.4" />
          <circle cx="20" cy="15.5" r="3.4" />
          <circle cx="27" cy="18" r="3.1" />
          <circle cx="15" cy="22" r="2.8" />
          <circle cx="23" cy="22" r="2.8" />
        </g>
      )}
      {id === "unknown" && (
        <text
          x="18"
          y="19"
          textAnchor="middle"
          fontSize="14"
          fontWeight="800"
          fill={stroke}
        >
          ؟
        </text>
      )}
    </svg>
  );
}
