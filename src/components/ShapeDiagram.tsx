import { FACE_SHAPES } from "../data/faceShapes";
import { FaceShapeId } from "../types/face";

interface ShapeDiagramProps {
  shape: FaceShapeId;
  active?: boolean;
  showCalipers?: boolean;
  className?: string;
}

export function ShapeDiagram({
  shape,
  active = false,
  showCalipers = true,
  className = "w-24 h-32",
}: ShapeDiagramProps) {
  const meta = FACE_SHAPES[shape];
  const { forehead, cheek, jaw } = meta.caliperLines;

  const strokeMain = active ? "#0F5C4D" : "#2D2F2B";
  const fillBg = active ? "rgba(15, 92, 77, 0.07)" : "rgba(20, 21, 19, 0.03)";
  const caliperColor = active ? "#0F5C4D" : "#787A73";

  return (
    <svg
      viewBox="0 0 120 172"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label={`نمودار هندسی فرم صورت ${meta.nameFa}`}
    >
      {/* Subtle vertical centerline */}
      {showCalipers && (
        <line
          x1="60"
          y1="10"
          x2="60"
          y2="162"
          stroke={caliperColor}
          strokeOpacity="0.28"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
      )}

      {/* Anatomical silhouette */}
      <path
        d={meta.svgOutlinePath}
        fill={fillBg}
        stroke={strokeMain}
        strokeWidth={active ? "2.2" : "1.6"}
        strokeLinejoin="round"
      />

      {/* Measurement calipers: Forehead, Cheekbone, Jawline */}
      {showCalipers && (
        <g stroke={caliperColor} strokeWidth="1.2" strokeOpacity={active ? "0.9" : "0.55"}>
          {/* Forehead */}
          <line x1={forehead[0]} y1={forehead[2]} x2={forehead[1]} y2={forehead[2]} />
          <circle cx={forehead[0]} cy={forehead[2]} r="2" fill={caliperColor} />
          <circle cx={forehead[1]} cy={forehead[2]} r="2" fill={caliperColor} />

          {/* Cheekbones */}
          <line
            x1={cheek[0]}
            y1={cheek[2]}
            x2={cheek[1]}
            y2={cheek[2]}
            strokeWidth="1.5"
          />
          <circle cx={cheek[0]} cy={cheek[2]} r="2.3" fill={caliperColor} />
          <circle cx={cheek[1]} cy={cheek[2]} r="2.3" fill={caliperColor} />

          {/* Jawline */}
          <line x1={jaw[0]} y1={jaw[2]} x2={jaw[1]} y2={jaw[2]} />
          <circle cx={jaw[0]} cy={jaw[2]} r="2" fill={caliperColor} />
          <circle cx={jaw[1]} cy={jaw[2]} r="2" fill={caliperColor} />
        </g>
      )}
    </svg>
  );
}
