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
  const softFill = active ? "rgba(15, 92, 77, 0.22)" : "rgba(45, 47, 43, 0.18)";
  const faceStroke = active ? "#0F5C4D" : "#787A73";

  const renderBeardZone = () => {
    switch (styleKey) {
      case "heavy_stubble":
        return (
          <g>
            {/* Light dotted/translucent stubble coverage across cheeks, jaw, chin */}
            <path
              d="M 24 72 C 26 84, 34 90, 44 92 L 50 92 C 53 89, 67 89, 70 92 L 76 92 C 86 90, 94 84, 96 72 C 97 98, 88 124, 75 138 C 68 145, 64 147, 60 147 C 56 147, 52 145, 45 138 C 32 124, 23 98, 24 72 Z"
              fill={softFill}
              stroke={accentFill}
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            {/* Mouth opening */}
            <path
              d="M 48 112 Q 60 116 72 112 Q 60 109 48 112 Z"
              fill="#FFFFFF"
            />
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
            <path
              d="M 47 111 Q 60 115 73 111 Q 60 108 47 111 Z"
              fill="#F7F7F5"
            />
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
            <path
              d="M 47 111 Q 60 115 73 111 Q 60 108 47 111 Z"
              fill="#F7F7F5"
            />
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
            <path
              d="M 47 111 Q 60 115 73 111 Q 60 108 47 111 Z"
              fill="#F7F7F5"
            />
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
            <path
              d="M 47 111 Q 60 115 73 111 Q 60 108 47 111 Z"
              fill="#F7F7F5"
            />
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
            {/* Distinct sculpted mustache */}
            <path
              d="M 40 108 C 46 101, 55 101, 60 105 C 65 101, 74 101, 80 108 C 75 112, 66 110, 60 109 C 54 110, 45 112, 40 108 Z"
              fill={active ? "#093D33" : "#141513"}
            />
            <path
              d="M 49 113 Q 60 116 71 113 Q 60 111 49 113 Z"
              fill="#F7F7F5"
            />
          </g>
        );

      case "balbo":
        return (
          <g>
            {/* Detached mustache */}
            <path
              d="M 44 106 C 49 101, 56 101, 60 104 C 64 101, 71 101, 76 106 C 72 109, 64 108, 60 107 C 56 108, 48 109, 44 106 Z"
              fill={accentFill}
              fillOpacity="0.9"
            />
            {/* Soul patch */}
            <path d="M 56 117 L 64 117 L 62 127 L 58 127 Z" fill={accentFill} fillOpacity="0.9" />
            {/* Disconnected chin & lower jaw band */}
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
            <path
              d="M 49 111 Q 60 115 71 111 Q 60 108 49 111 Z"
              fill="#F7F7F5"
            />
          </g>
        );

      case "van_dyke":
        return (
          <g>
            {/* Sculpted mustache */}
            <path
              d="M 42 107 C 48 100, 56 101, 60 104 C 64 101, 72 100, 78 107 C 72 110, 65 108, 60 107 C 55 108, 48 110, 42 107 Z"
              fill={accentFill}
              fillOpacity="0.9"
            />
            {/* Pointed chin beard */}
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
            {/* Thin mustache */}
            <path
              d="M 45 106 C 50 102, 56 102, 60 104 C 64 102, 70 102, 75 106 C 71 108, 64 107, 60 106 C 56 107, 49 108, 45 106 Z"
              fill={accentFill}
              fillOpacity="0.9"
            />
            {/* Vertical anchor stem + jaw rim */}
            <path d="M 57 116 L 63 116 L 63 145 L 57 145 Z" fill={accentFill} fillOpacity="0.9" />
            <path
              d="M 32 118 C 38 132, 48 142, 60 143 C 72 142, 82 132, 88 118 C 85 135, 74 148, 60 150 C 46 148, 35 135, 32 118 Z"
              fill={accentFill}
              fillOpacity="0.88"
            />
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

      {/* Minimal anatomical guides (eyes & nose bridge) */}
      <g stroke={faceStroke} strokeOpacity="0.32" strokeWidth="1.2" strokeLinecap="round">
        <path d="M 38 66 Q 45 63 51 66" />
        <path d="M 69 66 Q 75 63 82 66" />
        <path d="M 60 66 L 60 88 Q 57 91 54 90" />
      </g>

      {/* Beard coverage zone */}
      {renderBeardZone()}
    </svg>
  );
}
