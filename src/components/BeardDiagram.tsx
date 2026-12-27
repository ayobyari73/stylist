import { BeardStyleKey } from "../types/face";

interface BeardDiagramProps {
  styleKey: BeardStyleKey;
  active?: boolean;
  className?: string;
}

export function BeardDiagram({
  styleKey,
  active = false,
  className = "w-20 h-24",
}: BeardDiagramProps) {
  const accentFill = active ? "#0F5C4D" : "#2D2F2B";
  const softFill = active ? "rgba(15, 92, 77, 0.22)" : "rgba(45, 47, 43, 0.16)";
  const lightStubbleFill = active ? "rgba(15, 92, 77, 0.12)" : "rgba(45, 47, 43, 0.1)";
  const faceStroke = active ? "#0F5C4D" : "#787A73";

  const BEARD_SVG_ALIAS: Partial<Record<BeardStyleKey, BeardStyleKey>> = {
    shadow_stubble: "light_stubble",
    medium_stubble: "heavy_stubble",
    low_cheek_boxed: "short_boxed",
    tapered_short: "short_boxed",
    corporate_short: "short_boxed",
    hollywoodian: "fade_boxed",
    bandholz: "imperial_full",
    extended_goatee: "full_goatee",
    chin_curtain: "chin_strap",
    beardstache: "chevron_mustache",
    handlebar_mustache: "chevron_mustache",
    pencil_mustache: "chevron_mustache",
  };
  const renderKey: BeardStyleKey = BEARD_SVG_ALIAS[styleKey] ?? styleKey;

  const renderBeardZone = () => {
    switch (renderKey) {
      case "clean_shaven":
        return (
          <g>
            {/* Clean mouth & subtle jawline sheen */}
            <path
              d="M 48 112 Q 60 116 72 112"
              stroke={faceStroke}
              strokeOpacity="0.45"
              strokeWidth="1.5"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M 38 128 Q 60 144 82 128"
              stroke={accentFill}
              strokeOpacity="0.22"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeDasharray="3 3"
              fill="none"
            />
          </g>
        );

      case "light_stubble":
        return (
          <g>
            <path
              d="M 24 76 C 27 87, 35 92, 44 94 L 51 94 C 54 91, 66 91, 69 94 L 76 94 C 85 92, 93 87, 96 76 C 96 100, 88 125, 75 138 C 68 145, 64 147, 60 147 C 56 147, 52 145, 45 138 C 32 125, 24 100, 24 76 Z"
              fill={lightStubbleFill}
              stroke={accentFill}
              strokeOpacity="0.55"
              strokeWidth="0.9"
              strokeDasharray="1.5 2.5"
            />
            <path d="M 48 112 Q 60 116 72 112 Q 60 109 48 112 Z" fill="#FFFFFF" />
          </g>
        );

      case "heavy_stubble":
        return (
          <g>
            <path
              d="M 24 72 C 26 84, 34 90, 44 92 L 50 92 C 53 89, 67 89, 70 92 L 76 92 C 86 90, 94 84, 96 72 C 97 98, 88 124, 75 138 C 68 145, 64 147, 60 147 C 56 147, 52 145, 45 138 C 32 124, 23 98, 24 72 Z"
              fill={softFill}
              stroke={accentFill}
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <path d="M 48 112 Q 60 116 72 112 Q 60 109 48 112 Z" fill="#FFFFFF" />
          </g>
        );

      case "short_boxed":
        return (
          <g>
            <path
              d="M 23 70 L 25 84 C 31 92, 39 95, 46 96 L 74 96 C 81 95, 89 92, 95 84 L 97 70 C 98 99, 89 126, 76 140 C 69 147, 65 149, 60 149 C 55 149, 51 147, 44 140 C 31 126, 22 99, 23 70 Z"
              fill={accentFill}
              fillOpacity="0.82"
            />
            <path d="M 47 111 Q 60 115 73 111 Q 60 108 47 111 Z" fill="#F7F7F5" />
          </g>
        );

      case "fade_boxed":
        return (
          <g>
            {/* Faded cheek sidebands */}
            <path
              d="M 23 68 L 28 70 L 29 90 L 23 94 Z"
              fill={softFill}
            />
            <path
              d="M 97 68 L 92 70 L 91 90 L 97 94 Z"
              fill={softFill}
            />
            {/* Sharp lower boxed beard */}
            <path
              d="M 25 86 C 32 95, 40 97, 47 97 L 73 97 C 80 97, 88 95, 95 86 C 96 106, 87 128, 75 142 L 60 152 L 45 142 C 33 128, 24 106, 25 86 Z"
              fill={accentFill}
              fillOpacity="0.88"
            />
            <path d="M 47 111 Q 60 115 73 111 Q 60 108 47 111 Z" fill="#F7F7F5" />
          </g>
        );

      case "corporate_full":
        return (
          <g>
            <path
              d="M 22 66 C 28 82, 37 88, 46 92 L 74 92 C 83 88, 92 82, 98 66 C 100 102, 92 132, 78 148 C 70 154, 65 155, 60 155 C 55 155, 50 154, 42 148 C 28 132, 20 102, 22 66 Z"
              fill={accentFill}
              fillOpacity="0.88"
            />
            <path d="M 47 111 Q 60 115 73 111 Q 60 108 47 111 Z" fill="#F7F7F5" />
          </g>
        );

      case "ducktail":
        return (
          <g>
            <path
              d="M 23 74 C 29 88, 38 94, 47 96 L 73 96 C 82 94, 91 88, 97 74 C 96 104, 88 128, 76 144 L 60 163 L 44 144 C 32 128, 24 104, 23 74 Z"
              fill={accentFill}
              fillOpacity="0.88"
            />
            <path d="M 47 111 Q 60 115 73 111 Q 60 108 47 111 Z" fill="#F7F7F5" />
          </g>
        );

      case "imperial_full":
        return (
          <g>
            <path
              d="M 21 65 C 27 81, 36 88, 46 91 L 74 91 C 84 88, 93 81, 99 65 C 104 106, 99 144, 85 162 C 74 169, 66 170, 60 170 C 54 170, 46 169, 35 162 C 21 144, 16 106, 21 65 Z"
              fill={accentFill}
              fillOpacity="0.92"
            />
            <path d="M 47 111 Q 60 115 73 111 Q 60 108 47 111 Z" fill="#F7F7F5" />
          </g>
        );

      case "garibaldi":
        return (
          <g>
            <path
              d="M 21 68 C 28 82, 37 89, 47 92 L 73 92 C 83 89, 92 82, 99 68 C 103 106, 98 142, 82 158 C 72 164, 65 164, 60 164 C 55 164, 48 164, 38 158 C 22 142, 17 106, 21 68 Z"
              fill={accentFill}
              fillOpacity="0.9"
            />
            <path d="M 47 111 Q 60 115 73 111 Q 60 108 47 111 Z" fill="#F7F7F5" />
          </g>
        );

      case "verdi":
        return (
          <g>
            <path
              d="M 22 70 C 29 84, 38 91, 47 94 L 73 94 C 82 91, 91 84, 98 70 C 100 104, 93 136, 78 152 C 70 158, 65 159, 60 159 C 55 159, 50 158, 42 152 C 27 136, 20 104, 22 70 Z"
              fill={accentFill}
              fillOpacity="0.8"
            />
            <path
              d="M 40 108 C 46 101, 55 101, 60 105 C 65 101, 74 101, 80 108 C 75 112, 66 110, 60 109 C 54 110, 45 112, 40 108 Z"
              fill={active ? "#093D33" : "#141513"}
            />
            <path d="M 49 113 Q 60 116 71 113 Q 60 111 49 113 Z" fill="#F7F7F5" />
          </g>
        );

      case "balbo":
        return (
          <g>
            <path
              d="M 44 106 C 49 101, 56 101, 60 104 C 64 101, 71 101, 76 106 C 72 109, 64 108, 60 107 C 56 108, 48 109, 44 106 Z"
              fill={accentFill}
              fillOpacity="0.9"
            />
            <path d="M 56 117 L 64 117 L 62 127 L 58 127 Z" fill={accentFill} fillOpacity="0.9" />
            <path
              d="M 33 118 C 39 126, 48 129, 60 129 C 72 129, 81 126, 87 118 C 84 134, 74 148, 60 150 C 46 148, 36 134, 33 118 Z"
              fill={accentFill}
              fillOpacity="0.88"
            />
          </g>
        );

      case "full_goatee":
        return (
          <g>
            <path
              d="M 44 104 C 48 98, 72 98, 76 104 C 80 114, 78 134, 71 144 C 67 148, 64 150, 60 150 C 56 150, 53 148, 49 144 C 42 134, 40 114, 44 104 Z"
              fill={accentFill}
              fillOpacity="0.88"
            />
            <path d="M 49 111 Q 60 115 71 111 Q 60 108 49 111 Z" fill="#F7F7F5" />
          </g>
        );

      case "petite_goatee":
        return (
          <g>
            <path d="M 48 112 Q 60 116 72 112" stroke={faceStroke} strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" fill="none" />
            {/* Soul patch + chin puff */}
            <path
              d="M 55 118 L 65 118 L 66 134 C 65 142, 62 146, 60 146 C 58 146, 55 142, 54 134 Z"
              fill={accentFill}
              fillOpacity="0.9"
            />
          </g>
        );

      case "van_dyke":
        return (
          <g>
            <path
              d="M 42 107 C 48 100, 56 101, 60 104 C 64 101, 72 100, 78 107 C 72 110, 65 108, 60 107 C 55 108, 48 110, 42 107 Z"
              fill={accentFill}
              fillOpacity="0.9"
            />
            <path
              d="M 55 117 L 65 117 L 71 135 L 60 154 L 49 135 Z"
              fill={accentFill}
              fillOpacity="0.9"
            />
          </g>
        );

      case "anchor":
        return (
          <g>
            <path
              d="M 45 106 C 50 102, 56 102, 60 104 C 64 102, 70 102, 75 106 C 71 108, 64 107, 60 106 C 56 107, 49 108, 45 106 Z"
              fill={accentFill}
              fillOpacity="0.9"
            />
            <path d="M 57 116 L 63 116 L 63 145 L 57 145 Z" fill={accentFill} fillOpacity="0.9" />
            <path
              d="M 32 118 C 38 132, 48 142, 60 143 C 72 142, 82 132, 88 118 C 85 135, 74 148, 60 150 C 46 148, 35 135, 32 118 Z"
              fill={accentFill}
              fillOpacity="0.88"
            />
          </g>
        );

      case "chin_strap":
        return (
          <g>
            <path d="M 48 112 Q 60 116 72 112" stroke={faceStroke} strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" fill="none" />
            {/* Thin crisp strap running ear-to-ear along jawline */}
            <path
              d="M 22 69 L 27 71 C 29 101, 39 127, 51 138 C 56 142, 58 143, 60 143 C 62 143, 64 142, 69 138 C 81 127, 91 101, 93 71 L 98 69 C 96 103, 86 131, 72 143 C 66 148, 63 149, 60 149 C 57 149, 54 148, 48 143 C 34 131, 24 103, 22 69 Z"
              fill={accentFill}
              fillOpacity="0.9"
            />
          </g>
        );

      case "chevron_mustache":
        return (
          <g>
            {/* Full thick retro chevron mustache */}
            <path
              d="M 39 108 C 43 99, 54 98, 60 102 C 66 98, 77 99, 81 108 C 78 114, 71 113, 60 110 C 49 113, 42 114, 39 108 Z"
              fill={accentFill}
              fillOpacity="0.92"
            />
            <path d="M 50 115 Q 60 118 70 115" stroke={faceStroke} strokeOpacity="0.38" strokeWidth="1.3" strokeLinecap="round" fill="none" />
          </g>
        );

      case "mutton_chops":
        return (
          <g>
            {/* Wide bushy sideburns connected across mustache with bare chin */}
            <path
              d="M 21 67 C 30 78, 37 89, 44 98 C 50 97, 70 97, 76 98 C 83 89, 90 78, 99 67 C 102 96, 95 123, 80 137 C 75 130, 74 117, 71 110 L 49 110 C 46 117, 45 130, 40 137 C 25 123, 18 96, 21 67 Z"
              fill={accentFill}
              fillOpacity="0.88"
            />
            <path d="M 48 111 Q 60 115 72 111 Q 60 108 48 111 Z" fill="#F7F7F5" />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 120 174"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Clean head & jawline contour */}
      <path
        d="M 60 18 C 84 18, 98 37, 98 67 C 98 96, 89 124, 76 139 C 69 146, 65 149, 60 149 C 55 149, 51 146, 44 139 C 31 124, 22 96, 22 67 C 22 37, 36 18, 60 18 Z"
        fill="#FFFFFF"
        stroke={faceStroke}
        strokeWidth="1.4"
        strokeOpacity="0.65"
      />

      {/* Minimal anatomical guides */}
      <g stroke={faceStroke} strokeOpacity="0.32" strokeWidth="1.2" strokeLinecap="round">
        <path d="M 38 66 Q 45 63 51 66" />
        <path d="M 69 66 Q 75 63 82 66" />
        <path d="M 60 66 L 60 88 Q 57 91 54 90" />
      </g>

      {renderBeardZone()}
    </svg>
  );
}
