import { useEffect, useState } from "react";
import { Glasses, Scissors } from "lucide-react";
import { FACE_SHAPES, FACE_SHAPE_ORDER, formatFaNumber } from "../data/faceShapes";
import { FaceShapeId, FacialMetrics } from "../types/face";
import { ShapeDiagram } from "./ShapeDiagram";
import { ResponsiveMedia } from "./ResponsiveMedia";

interface ShapeAtlasProps {
  detectedShape: FaceShapeId | null;
  userMetrics: FacialMetrics | null;
  selectedShape?: FaceShapeId;
  onSelectShape?: (shape: FaceShapeId) => void;
  onExploreGlasses?: () => void;
  onExploreBeards?: () => void;
  onExploreHairstyles?: () => void;
}

const SHAPE_REFERENCE_PHOTOS: Partial<Record<FaceShapeId, string>> = {
  oval: "/images/shape-oval.jpg",
  round: "/images/shape-round.jpg",
  square: "/images/shape-square.jpg",
  oblong: "/images/shape-oblong.jpg",
  heart: "/images/shape-heart.jpg",
  diamond: "/images/shape-diamond.jpg",
};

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
  const [previewMode, setPreviewMode] = useState<"photo" | "diagram">("photo");
  const selected = selectedShape ?? internalSelected;
  const current = FACE_SHAPES[selected];
  const referencePhoto = SHAPE_REFERENCE_PHOTOS[selected] ?? null;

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
    <div className="space-y-6 animate-atelier-in">
      {/* Editorial Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#E4E0D8] bg-[#ECE9E2] min-h-[168px] sm:min-h-[192px] flex items-end sm:items-center">
        <ResponsiveMedia
          group="banner"
          itemKey="atlas_hero"
          fallbackSrc="/images/atlas-hero.jpg"
          alt="ابزارهای هندسی و دفتر طراحی تناسبات چهره"
          pictureClassName="absolute inset-0 w-full h-full block"
          imgClassName="w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-l from-[#F6F5F1]/95 via-[#F6F5F1]/82 to-[#F6F5F1]/25"
        />
        <div className="relative z-10 w-full p-5 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-xl">
            <div className="text-xs font-semibold text-[#0F5C4D] mb-1.5">
              مرجع هندسی و تصویری
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#161715] tracking-tight">
              اطلس ۷ فرم استاندارد صورت
            </h1>
            <p className="text-xs sm:text-sm text-[#4A4C47] mt-2 leading-relaxed">
              پرتره واقعی مرجع و نسبت‌های دقیق پیشانی، گونه‌ها و خط فک را در هر فرم بررسی و با نتایج اسکن خود مقایسه کنید.
            </p>
          </div>
          {detectedShape && selected !== detectedShape && (
            <a
              href={`/face-shapes/${detectedShape}`}
              onClick={(e) => {
                e.preventDefault();
                handleSelect(detectedShape);
              }}
              className="self-start sm:self-auto min-h-[40px] px-4 inline-flex items-center rounded-xl bg-white/90 hover:bg-white border border-[#E4E0D8] text-xs font-semibold text-[#0F5C4D] shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              مشاهده فرم شما ({FACE_SHAPES[detectedShape].nameFa})
            </a>
          )}
        </div>
      </section>

      {/* Interactive 7-shape selector strip (crawlable real URLs) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {FACE_SHAPE_ORDER.map((id) => {
          const item = FACE_SHAPES[id];
          const isSelected = selected === id;
          const isUserMatch = detectedShape === id;
          const thumbPhoto = SHAPE_REFERENCE_PHOTOS[id];
          return (
            <a
              key={id}
              href={`/face-shapes/${id}`}
              aria-current={isSelected ? "page" : undefined}
              onClick={(e) => {
                e.preventDefault();
                handleSelect(id);
              }}
              className={`group rounded-2xl border overflow-hidden text-center flex flex-col transition-all cursor-pointer ${
                isSelected
                  ? "bg-white border-[#0F5C4D] ring-1 ring-[#0F5C4D]/20 shadow-sm"
                  : "bg-white border-[#E4E0D8] hover:border-[#C5C0B6] hover:shadow-xs"
              }`}
            >
              <div className="relative aspect-[4/4] w-full bg-[#ECE9E2] flex items-center justify-center overflow-hidden">
                <ResponsiveMedia
                  group="banner"
                  itemKey={`shape_${id}`}
                  fallbackSrc={thumbPhoto}
                  alt={`نمونه فرم صورت ${item.nameFa}`}
                  pictureClassName="block w-full h-full"
                  imgClassName="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.04]"
                  fallback={<ShapeDiagram shape={id} active={isSelected} className="w-12 h-16" />}
                />
                {isUserMatch && (
                  <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-[#0F5C4D] text-white text-[10px] font-semibold">
                    شما
                  </span>
                )}
              </div>
              <div className="py-2.5 px-2">
                <div
                  className={`text-xs sm:text-sm font-semibold truncate ${
                    isSelected ? "text-[#0F5C4D]" : "text-[#161715]"
                  }`}
                >
                  {item.nameFa}
                </div>
              </div>
            </a>
          );
        })}
      </div>

      {/* Selected Shape Detailed Blueprint */}
      <section className="atelier-card rounded-3xl p-5 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Reference Portrait / Diagram Panel */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            {referencePhoto && (
              <div
                role="tablist"
                aria-label="حالت نمایش فرم صورت"
                className="grid grid-cols-2 gap-1 p-1 bg-[#EFECE6] rounded-xl"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewMode === "photo"}
                  onClick={() => setPreviewMode("photo")}
                  className={`min-h-[36px] rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    previewMode === "photo"
                      ? "bg-white text-[#161715] shadow-xs"
                      : "text-[#555650] hover:text-[#161715]"
                  }`}
                >
                  عکس مرجع واقعی
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewMode === "diagram"}
                  onClick={() => setPreviewMode("diagram")}
                  className={`min-h-[36px] rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    previewMode === "diagram"
                      ? "bg-white text-[#161715] shadow-xs"
                      : "text-[#555650] hover:text-[#161715]"
                  }`}
                >
                  نمودار هندسی
                </button>
              </div>
            )}

            <div className="relative aspect-[3/4] w-full rounded-2xl overflow-hidden bg-[#ECE9E2] border border-[#E4E0D8] flex flex-col items-center justify-center">
              {referencePhoto && previewMode === "photo" ? (
                <>
                  <ResponsiveMedia
                    group="banner"
                    itemKey={`shape_${selected}`}
                    fallbackSrc={referencePhoto}
                    alt={`پرتره مرجع فرم صورت ${current.nameFa}`}
                    pictureClassName="block w-full h-full"
                    imgClassName="w-full h-full object-cover object-top"
                  />
                  {/* Corner mini caliper badge */}
                  <div className="absolute bottom-3 left-3 p-2 rounded-xl bg-white/92 backdrop-blur-sm border border-[#E4E0D8] shadow-xs">
                    <ShapeDiagram shape={selected} active className="w-10 h-14" />
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center p-8 text-center">
                  <ShapeDiagram shape={selected} active className="w-44 h-60" />
                  {!referencePhoto && (
                    <span className="mt-4 text-xs text-[#555650]">
                      نمودار هندسی مرجع — فک عریض‌تر از پیشانی و گونه‌ها
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between px-1 text-xs text-[#555650]">
              <span>نسبت استاندارد طول به عرض</span>
              <span className="font-mono font-bold text-[#161715]">{current.idealRatioRange}</span>
            </div>
          </div>

          {/* Morphometric Breakdown */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <div className="text-xs font-medium text-[#0F5C4D] mb-1.5">
                {current.shortTag}
                {detectedShape === selected ? " · منطبق با آخرین اسکن شما" : ""}
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#161715] mb-3 tracking-tight">
                فرم صورت {current.nameFa}
              </h2>
              <p className="text-sm sm:text-base text-[#363834] leading-8">
                {current.summary}
              </p>
            </div>

            {/* Key anatomical markers */}
            <div className="pt-5 border-t border-[#ECE9E2]">
              <h3 className="text-xs font-bold text-[#75766F] mb-3.5">
                نشانه‌های کلیدی تشخیص
              </h3>
              <ul className="space-y-2.5 text-sm text-[#2D2F2B]">
                {current.keyMarkers.map((marker, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[#A87F43] mt-0.5 shrink-0">
                      ۰{formatFaNumber(idx + 1)}.
                    </span>
                    <span className="leading-relaxed">{marker}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Proportions Comparison (Ideal vs User's latest measurement if available) */}
            <div className="pt-5 border-t border-[#ECE9E2]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="text-xs font-bold text-[#75766F]">
                  پروفایل عرضی استاندارد
                  {userMetrics ? " (مقایسه با اسکن شما)" : ""}
                </h3>
                {userMetrics && (
                  <div className="flex items-center gap-3 text-[11px] text-[#555650]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-1.5 rounded-full bg-[#0F5C4D]" />
                      الگوی استاندارد
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-1.5 rounded-full bg-[#2D2F2B]" />
                      اندازه شما
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-4">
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
                  <div key={bar.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#2D2F2B]">{bar.label}</span>
                      <span className="font-mono tabular-nums text-[#555650]">
                        استاندارد {formatFaNumber(bar.ideal)}٪
                        {bar.user !== null ? ` · شما ${formatFaNumber(bar.user)}٪` : ""}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="h-2 w-full rounded-full bg-[#EFECE6] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0F5C4D] transition-all duration-500"
                          style={{ width: `${bar.ideal}%` }}
                        />
                      </div>
                      {bar.user !== null && (
                        <div className="h-1.5 w-full rounded-full bg-[#EFECE6] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#2D2F2B] transition-all duration-500"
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
              <div className="pt-5 border-t border-[#ECE9E2] flex flex-wrap items-center gap-2.5">
                {onExploreGlasses && (
                  <a
                    href="/glasses-guide"
                    onClick={(e) => {
                      e.preventDefault();
                      onExploreGlasses();
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EDF4F2] hover:bg-[#DFECE8] border border-[#CBE0D9] text-[#0F5C4D] text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Glasses className="w-4 h-4" />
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
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E3DA] text-[#161715] text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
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
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E3DA] text-[#161715] text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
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
