import { HairStyleKey } from "../types/face";

interface HairDiagramProps {
  styleKey: HairStyleKey;
  active?: boolean;
  className?: string;
}

export function HairDiagram({
  styleKey,
  active = false,
  className = "w-20 h-24",
}: HairDiagramProps) {
  const fill = active ? "#0F5C4D" : "#2D2F2B";
  const softFill = active ? "rgba(15, 92, 77, 0.25)" : "rgba(45, 47, 43, 0.2)";
  const faceStroke = active ? "#0F5C4D" : "#787A73";

  const renderHair = () => {
    switch (styleKey) {
      case "textured_crop":
      case "french_crop":
      case "edgar_crop":
        return (
          <g>
            <path d="M 27 64 C 24 38, 36 22, 60 22 C 84 22, 96 38, 93 64 L 89 56 C 85 48, 72 47, 60 49 C 48 47, 35 48, 31 56 Z" fill={fill} fillOpacity="0.9" />
            {styleKey === "edgar_crop" ? (
              <path d="M 33 49 L 87 49" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.5" strokeLinecap="round" />
            ) : styleKey === "french_crop" ? (
              <path d="M 34 50 Q 60 47 86 50" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.4" strokeLinecap="round" fill="none" />
            ) : (
              <path d="M 38 44 L 46 53 M 52 40 L 58 51 M 66 40 L 63 51 M 79 43 L 73 53" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
            )}
            <path d="M 27 64 L 29 77 L 25 80 Z M 93 64 L 91 77 L 95 80 Z" fill={softFill} />
          </g>
        );

      case "buzz_fade":
      case "crew_cut":
      case "high_and_tight":
      case "skin_fade_short":
        return (
          <g>
            <path
              d="M 26 60 C 26 36, 39 24, 60 24 C 81 24, 94 36, 94 60 C 90 48, 79 42, 60 42 C 41 42, 30 48, 26 60 Z"
              fill={styleKey === "buzz_fade" ? softFill : fill}
              fillOpacity={styleKey === "buzz_fade" ? 1 : styleKey === "high_and_tight" ? 0.85 : 0.72}
              stroke={fill}
              strokeWidth="1"
              strokeDasharray={styleKey === "buzz_fade" ? "2 2" : undefined}
            />
            {styleKey !== "buzz_fade" && (
              <path d="M 39 36 Q 60 29 81 36" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="1.4" strokeLinecap="round" fill="none" />
            )}
          </g>
        );

      case "side_part":
      case "ivy_league":
        return (
          <g>
            <path d="M 25 68 C 21 38, 36 20, 62 20 C 86 20, 99 38, 95 68 L 91 56 C 86 44, 72 39, 44 43 L 34 52 L 29 66 Z" fill={fill} fillOpacity="0.9" />
            <path d="M 41 25 L 44 43" stroke="#FFFFFF" strokeOpacity={styleKey === "ivy_league" ? "0.45" : "0.8"} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        );

      case "quiff":
      case "faux_hawk":
        return (
          <g>
            <path
              d={
                styleKey === "faux_hawk"
                  ? "M 30 64 C 28 42, 42 10, 60 9 C 78 10, 92 42, 90 64 L 87 52 C 81 38, 69 36, 60 38 C 51 36, 39 38, 33 52 Z"
                  : "M 27 66 C 22 40, 32 14, 58 12 C 81 10, 95 28, 93 66 L 89 53 C 83 40, 66 35, 45 41 L 31 53 Z"
              }
              fill={fill}
              fillOpacity="0.92"
            />
            <path d="M 44 26 Q 58 18 76 26" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          </g>
        );

      case "pompadour":
        return (
          <g>
            <path d="M 27 66 C 22 36, 28 8, 60 7 C 92 8, 98 36, 93 66 L 89 51 C 82 37, 68 35, 60 35 C 52 35, 38 37, 31 51 Z" fill={fill} fillOpacity="0.92" />
            <path d="M 38 22 C 48 12, 72 12, 82 22" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          </g>
        );

      case "slick_back":
        return (
          <g>
            <path d="M 26 67 C 24 38, 36 21, 60 21 C 84 21, 96 38, 94 67 L 91 54 C 86 42, 75 37, 60 37 C 45 37, 34 42, 29 54 Z" fill={fill} fillOpacity="0.9" />
            <path d="M 44 24 L 46 37 M 60 22 L 60 36 M 76 24 L 74 37" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.3" strokeLinecap="round" />
          </g>
        );

      case "curtains_middle":
      case "two_block":
        return (
          <g>
            <path
              d={
                styleKey === "two_block"
                  ? "M 24 72 C 20 42, 31 18, 60 18 C 89 18, 100 42, 96 72 L 90 60 C 86 47, 74 41, 60 38 C 46 41, 34 47, 30 60 Z"
                  : "M 22 86 C 18 48, 30 18, 60 18 C 90 18, 102 48, 98 86 L 90 78 C 88 54, 77 41, 60 34 C 43 41, 32 54, 30 78 Z"
              }
              fill={fill}
              fillOpacity="0.9"
            />
            <path d="M 60 19 L 60 36" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        );

      case "messy_fringe":
        return (
          <g>
            <path d="M 24 68 C 20 38, 34 18, 60 18 C 86 18, 100 38, 96 68 L 89 58 L 82 64 L 74 52 L 63 63 L 54 53 L 43 64 L 35 55 Z" fill={fill} fillOpacity="0.9" />
          </g>
        );

      case "medium_layered_m":
        return (
          <g>
            <path d="M 22 104 C 13 78, 14 42, 30 25 C 40 16, 50 15, 60 15 C 70 15, 80 16, 90 25 C 106 42, 107 78, 98 104 L 91 96 C 95 72, 92 48, 79 38 L 60 34 L 41 38 C 28 48, 25 72, 29 96 Z" fill={fill} fillOpacity="0.88" />
          </g>
        );

      case "curly_taper":
      case "curly_fringe":
      case "afro_taper":
        return (
          <g>
            {styleKey === "afro_taper" ? (
              <path d="M 24 58 C 20 26, 36 10, 60 10 C 84 10, 100 26, 96 58 C 90 43, 78 38, 60 38 C 42 38, 30 43, 24 58 Z" fill={fill} fillOpacity="0.94" />
            ) : (
              <>
                <circle cx="40" cy="30" r="10" fill={fill} />
                <circle cx="54" cy="22" r="12" fill={fill} />
                <circle cx="69" cy="23" r="11" fill={fill} />
                <circle cx="81" cy="32" r="10" fill={fill} />
                <circle cx="32" cy="43" r="8" fill={fill} />
                <circle cx="88" cy="44" r="8" fill={fill} />
                <circle cx="60" cy={styleKey === "curly_fringe" ? "44" : "35"} r="10" fill={fill} />
                {styleKey === "curly_fringe" && (
                  <>
                    <circle cx="46" cy="47" r="7.5" fill={fill} />
                    <circle cx="74" cy="47" r="7.5" fill={fill} />
                  </>
                )}
              </>
            )}
            <path d="M 25 60 L 29 74 L 25 76 Z M 95 60 L 91 74 L 95 76 Z" fill={softFill} />
          </g>
        );

      case "pixie_textured":
      case "bixie":
      case "child_classic_short":
      case "child_soft_taper":
      case "child_light_bangs":
        return (
          <g>
            <path d="M 23 76 C 18 44, 30 18, 60 18 C 88 18, 102 42, 96 76 L 91 66 C 88 52, 74 44, 52 50 L 34 62 L 28 74 Z" fill={fill} fillOpacity="0.9" />
            <path d="M 38 40 Q 56 32 76 42" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1.4" strokeLinecap="round" fill="none" />
          </g>
        );

      case "classic_bob":
      case "french_bob":
      case "a_line_bob":
      case "child_comfy_bob":
        return (
          <g>
            <path
              d={
                styleKey === "a_line_bob"
                  ? "M 18 136 C 12 88, 14 40, 32 23 C 42 15, 51 15, 60 15 C 69 15, 78 15, 88 23 C 106 40, 108 88, 102 124 L 86 120 C 90 96, 92 58, 82 40 L 60 35 L 38 40 C 28 58, 30 104, 34 132 Z"
                  : "M 18 128 C 12 88, 14 40, 32 23 C 42 15, 51 15, 60 15 C 69 15, 78 15, 88 23 C 106 40, 108 88, 102 128 L 86 126 C 90 100, 92 58, 82 40 L 60 35 L 38 40 C 28 58, 30 100, 34 126 Z"
              }
              fill={fill}
              fillOpacity="0.9"
            />
          </g>
        );

      case "lob_layered":
      case "butterfly_mid":
        return (
          <g>
            <path d="M 16 146 C 9 102, 12 42, 32 23 C 42 14, 51 14, 60 14 C 69 14, 78 14, 88 23 C 108 42, 111 102, 104 146 L 87 136 C 91 108, 94 60, 82 40 L 60 34 L 38 40 C 26 60, 29 108, 33 136 Z" fill={fill} fillOpacity="0.9" />
          </g>
        );

      case "curtain_bangs":
      case "face_framing_long":
        return (
          <g>
            <path d="M 14 156 C 8 110, 11 42, 31 22 C 42 14, 51 14, 60 14 C 69 14, 78 14, 89 22 C 109 42, 112 110, 106 156 L 86 152 C 92 112, 92 60, 60 34 C 28 60, 28 112, 34 152 Z" fill={fill} fillOpacity="0.9" />
            <path d="M 60 16 L 60 34" stroke="#FFFFFF" strokeOpacity="0.75" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        );

      case "soft_waves_long":
      case "curly_layers_round":
      case "u_v_shape_long":
        return (
          <g>
            <path
              d="M 17 162 C 10 142, 20 126, 13 106 C 7 86, 15 40, 32 22 C 42 14, 51 14, 60 14 C 69 14, 78 14, 88 22 C 105 40, 113 86, 107 106 C 100 126, 110 142, 103 162 L 85 158 C 90 132, 90 88, 86 60 C 83 45, 74 37, 60 36 C 46 37, 37 45, 34 60 C 30 88, 30 132, 35 158 Z"
              fill={fill}
              fillOpacity="0.9"
            />
          </g>
        );

      case "side_swept_bangs":
        return (
          <g>
            <path d="M 15 148 C 9 102, 12 42, 32 22 C 42 14, 51 14, 60 14 C 69 14, 78 14, 88 22 C 108 42, 111 102, 105 148 L 88 142 C 92 104, 92 52, 74 38 L 36 58 C 28 84, 29 116, 32 142 Z" fill={fill} fillOpacity="0.9" />
            <path d="M 74 22 L 72 38" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        );

      case "shoulder_shag":
      case "wolf_cut":
        return (
          <g>
            <path
              d="M 15 142 L 22 122 L 12 106 L 20 82 L 14 58 L 28 24 C 38 14, 50 12, 60 12 C 70 12, 82 14, 92 24 L 106 58 L 100 82 L 108 106 L 98 122 L 105 142 L 88 134 C 90 100, 90 58, 78 44 L 60 50 L 42 44 C 30 58, 30 100, 32 134 Z"
              fill={fill}
              fillOpacity="0.9"
            />
          </g>
        );

      case "sleek_ponytail":
      case "low_bun":
      case "half_up":
      case "child_braid_pony":
        return (
          <g>
            {styleKey === "low_bun" ? (
              <circle cx="94" cy="108" r="14" fill={fill} fillOpacity="0.85" />
            ) : styleKey === "half_up" ? (
              <path d="M 18 146 C 12 102, 14 44, 34 24 C 44 16, 52 16, 60 16 C 68 16, 76 16, 86 24 C 106 44, 108 102, 102 146 L 88 140 C 90 102, 92 60, 80 42 L 60 36 L 40 42 C 28 60, 30 102, 32 140 Z" fill={fill} fillOpacity="0.72" />
            ) : (
              <path d="M 76 22 C 92 22, 104 42, 102 86 C 100 108, 96 122, 90 132 C 88 108, 86 72, 76 42 Z" fill={fill} fillOpacity="0.7" />
            )}
            <path d="M 27 64 C 26 38, 38 22, 60 22 C 82 22, 94 38, 93 64 L 90 52 C 84 42, 73 36, 60 36 C 47 36, 36 42, 30 52 Z" fill={fill} fillOpacity="0.92" />
          </g>
        );
    }
  };

  const isLongOrFramed = [
    "classic_bob",
    "french_bob",
    "a_line_bob",
    "child_comfy_bob",
    "lob_layered",
    "butterfly_mid",
    "curtain_bangs",
    "face_framing_long",
    "soft_waves_long",
    "curly_layers_round",
    "u_v_shape_long",
    "side_swept_bangs",
    "shoulder_shag",
    "wolf_cut",
    "sleek_ponytail",
    "low_bun",
    "half_up",
    "child_braid_pony",
    "medium_layered_m",
  ].includes(styleKey);

  const renderFrontCap = () => {
    switch (styleKey) {
      case "curtain_bangs":
      case "face_framing_long":
      case "french_bob":
        return (
          <path
            d="M 27 62 C 26 39, 39 24, 60 24 C 81 24, 94 39, 93 62 L 88 58 C 82 44, 72 37, 60 36 C 48 37, 38 44, 32 58 Z"
            fill={fill}
            fillOpacity="0.95"
          />
        );
      case "side_swept_bangs":
        return (
          <path
            d="M 27 62 C 26 38, 39 24, 60 24 C 81 24, 94 38, 93 62 L 87 48 C 76 41, 56 44, 31 60 Z"
            fill={fill}
            fillOpacity="0.95"
          />
        );
      case "sleek_ponytail":
      case "low_bun":
      case "half_up":
      case "child_braid_pony":
        return (
          <path
            d="M 27 56 C 27 36, 40 24, 60 24 C 80 24, 93 36, 93 56 C 86 42, 74 36, 60 36 C 46 36, 34 42, 27 56 Z"
            fill={fill}
            fillOpacity="0.95"
          />
        );
      case "classic_bob":
      case "a_line_bob":
      case "child_comfy_bob":
      case "lob_layered":
      case "butterfly_mid":
      case "soft_waves_long":
      case "curly_layers_round":
      case "u_v_shape_long":
      case "medium_layered_m":
        return (
          <path
            d="M 27 58 C 27 37, 39 24, 60 24 C 81 24, 93 37, 93 58 C 87 44, 76 38, 60 37 C 44 38, 33 44, 27 58 Z"
            fill={fill}
            fillOpacity="0.95"
          />
        );
      case "shoulder_shag":
      case "wolf_cut":
        return (
          <path
            d="M 27 60 C 27 37, 39 23, 60 23 C 81 23, 93 37, 93 60 L 85 49 L 76 54 L 66 44 L 55 53 L 45 45 L 34 55 Z"
            fill={fill}
            fillOpacity="0.95"
          />
        );
      default:
        return null;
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
      {/* Render hair silhouette behind/around head */}
      {isLongOrFramed && renderHair()}

      {/* Clean oval head & jawline contour */}
      <path
        d="M 60 26 C 81 26, 93 43, 93 70 C 93 97, 85 123, 73 136 C 67 142, 63 144, 60 144 C 57 144, 53 142, 47 136 C 35 123, 27 97, 27 70 C 27 43, 39 26, 60 26 Z"
        fill="#FFFFFF"
        stroke={faceStroke}
        strokeWidth="1.4"
        strokeOpacity="0.65"
      />

      {/* Minimal facial reference lines */}
      <g stroke={faceStroke} strokeOpacity="0.34" strokeWidth="1.2" strokeLinecap="round">
        <path d="M 40 70 Q 46 67 52 70" />
        <path d="M 68 70 Q 74 67 80 70" />
        <path d="M 60 70 L 60 90 Q 57 93 55 92" />
        <path d="M 51 110 Q 60 114 69 110" />
      </g>

      {/* Render short/cropped hair layers or front fringe over forehead */}
      {isLongOrFramed ? renderFrontCap() : renderHair()}
    </svg>
  );
}
