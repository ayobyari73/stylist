import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { GLASSES_FRAMES } from "../data/glassesStyles";
import { formatFaNumber } from "../data/faceShapes";
import { GlassesFrameKey, LandmarkKeypoints } from "../types/face";
import { GlassesDiagram, GlassesFramePaths } from "./GlassesDiagram";

export const TRY_ON_FRAME_COLORS = [
  { id: "obsidian", label: "مشکی مات", color: "#141513" },
  { id: "tortoise", label: "لاک‌پشتی", color: "#5C3A21" },
  { id: "emerald", label: "سبز یشمی", color: "#0F5C4D" },
  { id: "gold", label: "طلایی", color: "#9C7A3C" },
  { id: "slate", label: "نقره‌ای / دودی", color: "#5A626A" },
] as const;

interface GlassesTryOnModalProps {
  frameKey: GlassesFrameKey | null;
  userImageDataUrl: string | null;
  userKeypoints: LandmarkKeypoints | null;
  onChangeFrame: (nextKey: GlassesFrameKey) => void;
  onClose: () => void;
}

export function GlassesTryOnModal({
  frameKey,
  userImageDataUrl,
  userKeypoints,
  onChangeFrame,
  onClose,
}: GlassesTryOnModalProps) {
  const [frameColor, setFrameColor] = useState<string>(TRY_ON_FRAME_COLORS[0].color);
  const [frameScale, setFrameScale] = useState<number>(1.0);
  const [frameOffsetY, setFrameOffsetY] = useState<number>(0);
  const previewImgRef = useRef<HTMLImageElement | null>(null);
  const [previewSize, setPreviewSize] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    if (!frameKey) return;
    setFrameScale(1.0);
    setFrameOffsetY(0);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [frameKey, onClose]);

  useLayoutEffect(() => {
    if (!frameKey) return;
    const el = previewImgRef.current;
    if (el && el.complete && el.naturalWidth > 0 && el.naturalHeight > 0) {
      setPreviewSize({ w: el.naturalWidth, h: el.naturalHeight });
    }
  }, [frameKey, userImageDataUrl]);

  const tryOnGeometry = useMemo(() => {
    if (!userKeypoints || !previewSize) return null;
    const { w, h } = previewSize;
    const lx = userKeypoints.cheekLeft.x * w;
    const ly = userKeypoints.cheekLeft.y * h;
    const rx = userKeypoints.cheekRight.x * w;
    const ry = userKeypoints.cheekRight.y * h;
    const gx = userKeypoints.glabella.x * w;
    const gy = userKeypoints.glabella.y * h;
    const noseY = userKeypoints.noseTip.y * h;

    const faceWidthPx = Math.hypot(rx - lx, ry - ly);
    const leftPt = lx <= rx ? { x: lx, y: ly } : { x: rx, y: ry };
    const rightPt = lx <= rx ? { x: rx, y: ry } : { x: lx, y: ly };
    const angleRad = Math.atan2(rightPt.y - leftPt.y, rightPt.x - leftPt.x);
    const centerY = gy + (noseY - gy) * 0.24 + (frameOffsetY / 100) * faceWidthPx;
    const drawW = faceWidthPx * 1.06 * frameScale;
    const drawH = drawW * (74 / 132);

    return {
      cx: gx,
      cy: centerY,
      w: drawW,
      h: drawH,
      angleDeg: (angleRad * 180) / Math.PI,
      vw: w,
      vh: h,
    };
  }, [userKeypoints, previewSize, frameScale, frameOffsetY]);

  if (!frameKey || !userImageDataUrl) return null;

  const activeFrame = GLASSES_FRAMES.find((f) => f.key === frameKey);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="تست مجازی فریم عینک روی عکس شما"
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-3xl max-h-[94vh] overflow-y-auto p-5 sm:p-6 pb-safe space-y-5 shadow-2xl animate-atelier-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#161715]">
              تست فریم: {activeFrame?.nameFa}
            </h2>
            <p className="text-xs text-[#75766F]">
              تراز خودکار روی نقاط چهره اسکن‌شده شما · اندازه و جایگاه قابل تنظیم است
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-[#F3F1EC] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5 text-[#555650]" />
          </button>
        </div>

        {/* Shared Grid Cell ensuring zero misalignment between img and SVG */}
        <div className="w-full rounded-2xl overflow-hidden bg-[#ECE9E2] border border-[#E4E0D8] grid max-h-[380px]">
          <img
            ref={previewImgRef}
            src={userImageDataUrl}
            alt="پیش‌نمایش مجازی فریم عینک روی صورت"
            onLoad={(e) => {
              const el = e.currentTarget;
              if (el.naturalWidth > 0 && el.naturalHeight > 0) {
                setPreviewSize({ w: el.naturalWidth, h: el.naturalHeight });
              }
            }}
            className="col-start-1 row-start-1 w-full h-full max-h-[380px] object-contain block"
          />
          {tryOnGeometry && (
            <svg
              viewBox={`0 0 ${tryOnGeometry.vw} ${tryOnGeometry.vh}`}
              preserveAspectRatio="xMidYMid meet"
              className="col-start-1 row-start-1 w-full h-full max-h-[380px] pointer-events-none"
              aria-hidden="true"
            >
              <g
                transform={`translate(${tryOnGeometry.cx}, ${tryOnGeometry.cy}) rotate(${tryOnGeometry.angleDeg}) scale(${tryOnGeometry.w / 132}) translate(-66, -37)`}
                fill="none"
              >
                <GlassesFramePaths
                  frameKey={frameKey}
                  overlayMode
                  strokeColor={frameColor}
                />
              </g>
            </svg>
          )}
        </div>

        {/* Frame Color & Fit Controls */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#2D2F2B]">رنگ فریم</span>
            <div className="flex items-center gap-2">
              {TRY_ON_FRAME_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  title={c.label}
                  aria-label={c.label}
                  onClick={() => setFrameColor(c.color)}
                  className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                    frameColor === c.color ? "ring-2 ring-offset-2 ring-[#0F5C4D] scale-105" : ""
                  }`}
                  style={{ backgroundColor: c.color }}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-2">
              <div className="flex justify-between text-[#555650]">
                <span>اندازه فریم</span>
                <span className="font-mono tabular-nums font-semibold text-[#161715]">
                  {formatFaNumber(Math.round(frameScale * 100))}٪
                </span>
              </div>
              <input
                type="range"
                min="0.82"
                max="1.22"
                step="0.02"
                value={frameScale}
                onChange={(e) => setFrameScale(parseFloat(e.target.value))}
                className="w-full atelier-slider cursor-pointer"
              />
            </label>

            <label className="space-y-2">
              <div className="flex justify-between text-[#555650]">
                <span>جابه‌جایی بالا / پایین</span>
                <span className="font-mono tabular-nums font-semibold text-[#161715]">
                  {formatFaNumber(frameOffsetY)}
                </span>
              </div>
              <input
                type="range"
                min="-12"
                max="12"
                step="1"
                value={frameOffsetY}
                onChange={(e) => setFrameOffsetY(parseInt(e.target.value, 10))}
                className="w-full atelier-slider cursor-pointer"
              />
            </label>
          </div>

          {/* Quick Switcher across all 18 frames */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#555650]">تعویض سریع فریم</div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {GLASSES_FRAMES.map((item) => {
                const active = item.key === frameKey;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onChangeFrame(item.key)}
                    className={`shrink-0 p-2 rounded-xl border transition-colors cursor-pointer flex flex-col items-center gap-1 min-w-[78px] ${
                      active
                        ? "border-[#0F5C4D] bg-[#EDF4F2]"
                        : "border-[#E4E0D8] bg-white hover:bg-[#F6F5F1]"
                    }`}
                  >
                    <GlassesDiagram frameKey={item.key} active={active} className="w-14 h-8" />
                    <span className="text-[11px] font-medium text-[#2D2F2B] whitespace-nowrap">
                      {item.englishName.split(" ")[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
