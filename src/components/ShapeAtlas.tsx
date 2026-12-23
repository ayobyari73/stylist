import { useEffect, useState } from "react";
import { Glasses, Scissors } from "lucide-react";
import { FACE_SHAPES, FACE_SHAPE_ORDER, formatFaNumber } from "../data/faceShapes";
import { FaceShapeId, FacialMetrics } from "../types/face";
import { ShapeDiagram } from "./ShapeDiagram";

interface ShapeAtlasProps {
  detectedShape: FaceShapeId | null;
  userMetrics: FacialMetrics | null;
  selectedShape?: FaceShapeId;
  onSelectShape?: (shape: FaceShapeId) => void;
  onExploreGlasses?: () => void;
  onExploreBeards?: () => void;
  onExploreHairstyles?: () => void;
}

export function ShapeAtlas({
  detectedShape,
  userMetrics,
  selectedShape,
  onSelectShape,
  onExploreGlasses,
  onExploreBeards,
  onExploreHairstyles,
}: ShapeAtlasProps) {
  const [internalSelected, setInternalSelected] = useState<FaceShapeId>(
    selectedShape ?? detectedShape ?? "oval"
  );
  const selected = selectedShape ?? internalSelected;
  const current = FACE_SHAPES[selected];

  const handleSelect = (id: FaceShapeId) => {
    setInternalSelected(id);
    onSelectShape?.(id);
  };

  useEffect(() => {
    if (!selectedShape && detectedShape) {
      setInternalSelected(detectedShape);
    }
  }, [detectedShape, selectedShape]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#141513] tracking-tight">
            اطلس ۷ فرم استاندارد صورت
          </h1>
          <p className="text-sm text-[#575854] mt-1.5">
            تناسبات هندسی پیشانی، گونه‌ها و خط فک در هر فرم را بررسی و با نتایج خود مقایسه کنید
          </p>
        </div>
        {detectedShape && selected !== detectedShape && (
          <a
            href={`/face-shapes/${detectedShape}`}
            onClick={(e) => {
              e.preventDefault();
              handleSelect(detectedShape);
            }}
            className="self-start sm:self-auto min-h-[40px] inline-flex items-center px-2 text-xs font-semibold text-[#0F5C4D] hover:underline cursor-pointer whitespace-nowrap"
          >
            مشاهده فرم تشخیص‌داده‌شده شما ({FACE_SHAPES[detectedShape].nameFa})
          </a>
        )}
      </div>

      {/* Interactive 7-shape selector strip (crawlable real URLs) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {FACE_SHAPE_ORDER.map((id) => {
          const item = FACE_SHAPES[id];
          const isSelected = selected === id;
          const isUserMatch = detectedShape === id;
          return (
            <a
              key={id}
              href={`/face-shapes/${id}`}
              aria-current={isSelected ? "page" : undefined}
              onClick={(e) => {
                e.preventDefault();
                handleSelect(id);
              }}
              className={`min-h-[120px] p-3.5 rounded-2xl border text-center flex flex-col items-center justify-between gap-2 transition-colors cursor-pointer ${
                isSelected
                  ? "bg-white border-[#0F5C4D] shadow-xs"
                  : "bg-white/70 border-[#E5E5E0] hover:bg-white hover:border-[#C7C8C2]"
              }`}
            >
              <ShapeDiagram shape={id} active={isSelected} className="w-12 h-16" />
              <div>
                <div
                  className={`text-xs sm:text-sm font-semibold ${
                    isSelected ? "text-[#0F5C4D]" : "text-[#141513]"
                  }`}
                >
                  {item.nameFa}
                </div>
                {isUserMatch && (
                  <div className="text-[11px] text-[#0F5C4D] mt-0.5">فرم شما</div>
                )}
              </div>
            </a>
          );
        })}
      </div>

      {/* Selected Shape Detailed Blueprint */}
      <section className="bg-white rounded-3xl border border-[#E5E5E0] p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-4 flex flex-col items-center justify-center py-6 rounded-2xl bg-[#F7F7F5] border border-[#EFEFEA]">
            <ShapeDiagram shape={selected} active className="w-40 h-56" />
            <div className="mt-4 text-xs text-[#575854]">
              نسبت استاندارد طول به عرض: <span className="font-semibold text-[#141513]">{current.idealRatioRange}</span>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <div>
              <div className="text-xs text-[#575854] mb-1.5">
                {current.shortTag}
                {detectedShape === selected ? " · منطبق با آخرین اسکن شما" : ""}
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#141513] mb-3">
                فرم صورت {current.nameFa}
              </h2>
              <p className="text-sm sm:text-base text-[#2D2F2B] leading-8">
                {current.summary}
              </p>
            </div>

            {/* Key anatomical markers */}
            <div className="pt-4 border-t border-[#EFEFEA]">
              <h3 className="text-xs font-semibold text-[#6B6D67] mb-3">
                نشانه‌های کلیدی تشخیص
              </h3>
              <ul className="space-y-2 text-sm text-[#2D2F2B]">
                {current.keyMarkers.map((marker, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs text-[#0F5C4D] mt-0.5">
                      ۰{formatFaNumber(idx + 1)}.
                    </span>
                    <span>{marker}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Proportions Comparison (Ideal vs User's latest measurement if available) */}
            <div className="pt-4 border-t border-[#EFEFEA]">
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <h3 className="text-xs font-semibold text-[#6B6D67]">
                  پروفایل عرضی استاندارد
                  {userMetrics ? " (مقایسه با اسکن شما)" : ""}
                </h3>
                {userMetrics && (
                  <div className="text-[11px] text-[#575854]">
                    سبز: الگوی استاندارد · ذغالی: اندازه شما
                  </div>
                )}
              </div>

              <div className="space-y-3.5">
                {(
                  [
                    {
                      label: "پیشانی",
                      ideal: current.proportions.forehead,
                      user: userMetrics?.widthProfile.forehead ?? null,
                    },
                    {
                      label: "گونه‌ها",
                      ideal: current.proportions.cheekbones,
                      user: userMetrics?.widthProfile.cheekbones ?? null,
                    },
                    {
                      label: "خط فک",
                      ideal: current.proportions.jawline,
                      user: userMetrics?.widthProfile.jawline ?? null,
                    },
                    {
                      label: "چانه",
                      ideal: current.proportions.chin,
                      user: userMetrics?.widthProfile.chin ?? null,
                    },
                  ] as const
                ).map((bar) => (
                  <div key={bar.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#2D2F2B]">{bar.label}</span>
                      <span className="font-mono tabular-nums text-[#575854]">
                        استاندارد {formatFaNumber(bar.ideal)}٪
                        {bar.user !== null ? ` · شما ${formatFaNumber(bar.user)}٪` : ""}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="h-1.5 w-full rounded-full bg-[#EFEFEA] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0F5C4D]"
                          style={{ width: `${bar.ideal}%` }}
                        />
                      </div>
                      {bar.user !== null && (
                        <div className="h-1.5 w-full rounded-full bg-[#EFEFEA] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#2D2F2B]"
                            style={{ width: `${bar.user}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {(onExploreGlasses || onExploreBeards || onExploreHairstyles) && (
              <div className="pt-4 border-t border-[#EFEFEA] flex flex-wrap items-center gap-2.5">
                {onExploreGlasses && (
                  <a
                    href="/glasses-guide"
                    onClick={(e) => {
                      e.preventDefault();
                      onExploreGlasses();
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F2F2EE] hover:bg-[#E7E7E1] text-[#141513] text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Glasses className="w-4 h-4 text-[#0F5C4D]" />
                    <span>راهنمای عینک مناسب</span>
                  </a>
                )}
                {onExploreBeards && (
                  <a
                    href="/beard-styles"
                    onClick={(e) => {
                      e.preventDefault();
                      onExploreBeards();
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F2F2EE] hover:bg-[#E7E7E1] text-[#141513] text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Scissors className="w-4 h-4 text-[#0F5C4D]" />
                    <span>مدل‌های ریش مناسب</span>
                  </a>
                )}
                {onExploreHairstyles && (
                  <a
                    href="/hairstyles"
                    onClick={(e) => {
                      e.preventDefault();
                      onExploreHairstyles();
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F2F2EE] hover:bg-[#E7E7E1] text-[#141513] text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Scissors className="w-4 h-4 text-[#0F5C4D]" />
                    <span>مدل‌های موی مناسب</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
