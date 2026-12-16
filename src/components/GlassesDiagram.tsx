import { GlassesFrameKey } from "../types/face";

interface GlassesDiagramProps {
  frameKey: GlassesFrameKey;
  active?: boolean;
  className?: string;
}

export function GlassesDiagram({
  frameKey,
  active = false,
  className = "w-24 h-16",
}: GlassesDiagramProps) {
  const stroke = active ? "#0F5C4D" : "#1F211E";
  const lensFill = active ? "rgba(15, 92, 77, 0.08)" : "rgba(20, 21, 19, 0.04)";
  const accent = active ? "#0F5C4D" : "#575854";

  const renderFrame = () => {
    switch (frameKey) {
      case "rectangular":
        return (
          <g>
            <rect x="14" y="24" width="44" height="24" rx="4" fill={lensFill} stroke={stroke} strokeWidth="2.8" />
            <rect x="74" y="24" width="44" height="24" rx="4" fill={lensFill} stroke={stroke} strokeWidth="2.8" />
            <path d="M 58 32 Q 66 28 74 32" stroke={stroke} strokeWidth="2.6" fill="none" />
            <line x1="6" y1="29" x2="14" y2="29" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
            <line x1="118" y1="29" x2="126" y2="29" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
          </g>
        );

      case "wayfarer":
        return (
          <g>
            <path
              d="M 12 22 L 58 24 L 55 47 C 54 51, 48 53, 35 53 C 22 53, 17 49, 15 43 Z"
              fill={lensFill}
              stroke={stroke}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path
              d="M 120 22 L 74 24 L 77 47 C 78 51, 84 53, 97 53 C 110 53, 115 49, 117 43 Z"
              fill={lensFill}
              stroke={stroke}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path d="M 57 29 Q 66 25 75 29" stroke={stroke} strokeWidth="3" fill="none" />
            <line x1="6" y1="25" x2="13" y2="25" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
            <line x1="119" y1="25" x2="126" y2="25" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
          </g>
        );

      case "round_classic":
        return (
          <g>
            <circle cx="38" cy="38" r="20" fill={lensFill} stroke={stroke} strokeWidth="2.2" />
            <circle cx="94" cy="38" r="20" fill={lensFill} stroke={stroke} strokeWidth="2.2" />
            <path d="M 58 35 Q 66 29 74 35" stroke={stroke} strokeWidth="2.2" fill="none" />
            <line x1="8" y1="35" x2="18" y2="35" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
            <line x1="114" y1="35" x2="124" y2="35" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          </g>
        );

      case "browline":
        return (
          <g>
            {/* Thin metal lower rims */}
            <path
              d="M 15 28 L 57 29 L 55 46 C 53 52, 46 54, 36 54 C 24 54, 18 50, 16 44 Z"
              fill={lensFill}
              stroke={accent}
              strokeWidth="1.5"
            />
            <path
              d="M 117 28 L 75 29 L 77 46 C 79 52, 86 54, 96 54 C 108 54, 114 50, 116 44 Z"
              fill={lensFill}
              stroke={accent}
              strokeWidth="1.5"
            />
            {/* Bold upper acetate browbars */}
            <path
              d="M 12 29 C 16 21, 44 20, 58 27"
              stroke={stroke}
              strokeWidth="5.2"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M 120 29 C 116 21, 88 20, 74 27"
              stroke={stroke}
              strokeWidth="5.2"
              strokeLinecap="round"
              fill="none"
            />
            <path d="M 58 29 Q 66 25 74 29" stroke={accent} strokeWidth="2" fill="none" />
          </g>
        );

      case "aviator":
        return (
          <g>
            {/* Teardrop lenses */}
            <path
              d="M 13 24 C 24 21, 48 21, 58 27 C 59 42, 50 56, 36 57 C 21 57, 13 45, 13 24 Z"
              fill={lensFill}
              stroke={stroke}
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <path
              d="M 119 24 C 108 21, 84 21, 74 27 C 73 42, 82 56, 96 57 C 111 57, 119 45, 119 24 Z"
              fill={lensFill}
              stroke={stroke}
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            {/* Signature double bridge */}
            <line x1="51" y1="22" x2="81" y2="22" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
            <path d="M 58 29 Q 66 26 74 29" stroke={stroke} strokeWidth="1.9" fill="none" />
            <line x1="6" y1="26" x2="13" y2="26" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
            <line x1="119" y1="26" x2="126" y2="26" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          </g>
        );

      case "oval_slim":
        return (
          <g>
            <ellipse cx="37" cy="37" rx="22" ry="15" fill={lensFill} stroke={stroke} strokeWidth="2.1" />
            <ellipse cx="95" cy="37" rx="22" ry="15" fill={lensFill} stroke={stroke} strokeWidth="2.1" />
            <path d="M 59 35 Q 66 30 73 35" stroke={stroke} strokeWidth="2.1" fill="none" />
            <line x1="7" y1="35" x2="15" y2="35" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />
            <line x1="117" y1="35" x2="125" y2="35" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />
          </g>
        );

      case "cat_eye":
        return (
          <g>
            <path
              d="M 9 19 C 26 22, 48 24, 58 31 C 57 46, 48 53, 35 52 C 21 51, 14 40, 9 19 Z"
              fill={lensFill}
              stroke={stroke}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M 123 19 C 106 22, 84 24, 74 31 C 75 46, 84 53, 97 52 C 111 51, 118 40, 123 19 Z"
              fill={lensFill}
              stroke={stroke}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path d="M 58 32 Q 66 28 74 32" stroke={stroke} strokeWidth="2.6" fill="none" />
          </g>
        );

      case "geometric_hex":
        return (
          <g>
            <polygon
              points="23,21 51,21 59,36 49,54 25,54 15,36"
              fill={lensFill}
              stroke={stroke}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <polygon
              points="81,21 109,21 117,36 107,54 83,54 73,36"
              fill={lensFill}
              stroke={stroke}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M 58 33 Q 66 28 74 33" stroke={stroke} strokeWidth="2.1" fill="none" />
            <line x1="7" y1="33" x2="16" y2="33" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />
            <line x1="116" y1="33" x2="125" y2="33" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />
          </g>
        );

      case "oversized_square":
        return (
          <g>
            <rect x="11" y="17" width="48" height="41" rx="8" fill={lensFill} stroke={stroke} strokeWidth="3.3" />
            <rect x="73" y="17" width="48" height="41" rx="8" fill={lensFill} stroke={stroke} strokeWidth="3.3" />
            <path d="M 59 27 Q 66 23 73 27" stroke={stroke} strokeWidth="3.2" fill="none" />
            <line x1="5" y1="24" x2="11" y2="24" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
            <line x1="121" y1="24" x2="127" y2="24" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
          </g>
        );

      case "rimless":
        return (
          <g>
            <rect
              x="14"
              y="24"
              width="44"
              height="26"
              rx="6"
              fill={lensFill}
              stroke={accent}
              strokeWidth="1.2"
              strokeDasharray="3 2"
            />
            <rect
              x="74"
              y="24"
              width="44"
              height="26"
              rx="6"
              fill={lensFill}
              stroke={accent}
              strokeWidth="1.2"
              strokeDasharray="3 2"
            />
            {/* Minimal bridge & temple pins */}
            <path d="M 56 34 Q 66 29 76 34" stroke={stroke} strokeWidth="2.2" fill="none" />
            <circle cx="56" cy="34" r="1.8" fill={stroke} />
            <circle cx="76" cy="34" r="1.8" fill={stroke} />
            <line x1="6" y1="34" x2="17" y2="34" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="17" cy="34" r="1.8" fill={stroke} />
            <line x1="115" y1="34" x2="126" y2="34" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="115" cy="34" r="1.8" fill={stroke} />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 132 74"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle browline reference arcs */}
      <path
        d="M 18 14 Q 37 10 54 14"
        stroke={accent}
        strokeOpacity="0.24"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M 78 14 Q 95 10 114 14"
        stroke={accent}
        strokeOpacity="0.24"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      {renderFrame()}
    </svg>
  );
}
