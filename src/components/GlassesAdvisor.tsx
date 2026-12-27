import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  Check,
  Copy,
  Eye,
  Glasses,
  Info,
  Scale,
  Search,
  X,
} from "lucide-react";
import {
  GLASSES_FRAMES,
  GlassesFrameCatalogItem,
  GlassesWeightFilter,
  GlassesWidthFilter,
  getFrameMatchScore,
} from "../data/glassesStyles";
import { FACE_SHAPES, FACE_SHAPE_ORDER, formatFaNumber } from "../data/faceShapes";
import {
  AiGlassesGuide,
  FaceShapeId,
  GlassesFrameKey,
  LandmarkKeypoints,
} from "../types/face";
import { GlassesDiagram, GlassesFramePaths } from "./GlassesDiagram";

interface GlassesAdvisorProps {
  detectedShape: FaceShapeId | null;
  aiGlassesGuide: AiGlassesGuide | null;
  userImageDataUrl?: string | null;
  userKeypoints?: LandmarkKeypoints | null;
  onStartScan: () => void;
}

type UsageFilter = "all" | "optical" | "sun";

const FRAME_COLORS = [
  { id: "obsidian", label: "مشکی مات", color: "#141513" },
  { id: "tortoise", label: "لاک‌پشتی", color: "#5C3A21" },
  { id: "emerald", label: "سبز یشمی", color: "#0F5C4D" },
  { id: "gold", label: "طلایی", color: "#9C7A3C" },
  { id: "slate", label: "نقره‌ای / دودی", color: "#5A626A" },
] as const;

export function GlassesAdvisor({
  detectedShape,
  aiGlassesGuide,
  userImageDataUrl = null,
  userKeypoints = null,
  onStartScan,
}: GlassesAdvisorProps) {
  const [selectedShape, setSelectedShape] = useState<FaceShapeId>(detectedShape ?? "oval");
  const [usageFilter, setUsageFilter] = useState<UsageFilter>("all");
  const [weightFilter, setWeightFilter] = useState<"all" | GlassesWeightFilter>("all");
  const [widthFilter, setWidthFilter] = useState<"all" | GlassesWidthFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showOnlyRecommended, setShowOnlyRecommended] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [compareKeys, setCompareKeys] = useState<GlassesFrameKey[]>([]);
  const [detailItem, setDetailItem] = useState<GlassesFrameCatalogItem | null>(null);

  // Interactive Virtual Try-On state (uses real captured photo + MediaPipe keypoints)
  const [tryOnKey, setTryOnKey] = useState<GlassesFrameKey | null>(null);
  const [frameColor, setFrameColor] = useState<string>(FRAME_COLORS[0].color);
  const [frameScale, setFrameScale] = useState<number>(1.0);
  const [frameOffsetY, setFrameOffsetY] = useState<number>(0);
  const previewImgRef = useRef<HTMLImageElement | null>(null);
  const [previewSize, setPreviewSize] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    if (detectedShape) {
      setSelectedShape(detectedShape);
    }
  }, [detectedShape]);

  useLayoutEffect(() => {
    if (!tryOnKey) return;
    const el = previewImgRef.current;
    if (el && el.complete && el.naturalWidth > 0 && el.naturalHeight > 0) {
      setPreviewSize({ w: el.naturalWidth, h: el.naturalHeight });
    }
  }, [tryOnKey, userImageDataUrl]);

  const shapeMeta = FACE_SHAPES[selectedShape];
  const showAiPersonal = Boolean(aiGlassesGuide && detectedShape === selectedShape);
  const canTryOn = Boolean(userImageDataUrl && userKeypoints);

  const filteredFrames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GLASSES_FRAMES.filter((f) => {
      if (showOnlyRecommended && f.avoidFor.includes(selectedShape)) return false;
      if (usageFilter !== "all" && f.usage !== "both" && f.usage !== usageFilter) return false;
      if (weightFilter !== "all" && f.frameWeight !== weightFilter) return false;
      if (widthFilter !== "all" && !f.recommendedWidths.includes(widthFilter)) return false;
      if (q) {
        const hay = `${f.nameFa} ${f.englishName} ${f.styleVibeFa} ${f.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort(
      (a, b) => getFrameMatchScore(b, selectedShape) - getFrameMatchScore(a, selectedShape)
    );
  }, [selectedShape, usageFilter, weightFilter, widthFilter, searchQuery, showOnlyRecommended]);

  const avoidList = useMemo(
    () => GLASSES_FRAMES.filter((f) => f.avoidFor.includes(selectedShape)),
    [selectedShape]
  );

  const compareItems = useMemo(
    () =>
      compareKeys
        .map((k) => GLASSES_FRAMES.find((f) => f.key === k))
        .filter((x): x is GlassesFrameCatalogItem => Boolean(x)),
    [compareKeys]
  );

  const toggleCompare = (key: GlassesFrameKey) => {
    setCompareKeys((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      if (prev.length >= 3) return [...prev.slice(1), key];
      return [...prev, key];
    });
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Ignore clipboard failures gracefully
    }
  };

  const buildCopyText = (frame: GlassesFrameCatalogItem) =>
    `فریم ${frame.nameFa} (${frame.englishName}) برای فرم صورت ${shapeMeta.nameFa} (${frame.usageLabelFa}) — عدسی ${frame.lensWidthMm}، پل ${frame.bridgeMm}، دسته ${frame.templeMm}. ${frame.bridgeAndFitTip}`;

  const resetFilters = () => {
    setUsageFilter("all");
    setWeightFilter("all");
    setWidthFilter("all");
    setSearchQuery("");
    setShowOnlyRecommended(true);
  };

  // Compute exact anchor position on the user's face for Virtual Frame Try-On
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
    // Ensure the left endpoint is always visually leftmost so mirrored front-camera selfies
    // never produce a negative dx and rotate the frame 180° upside-down.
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

  return (
    <div className="space-y-6 animate-atelier-in">
      {/* Editorial Eyewear Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#E4E0D8] bg-[#EAE7E0] min-h-[172px] sm:min-h-[200px] flex items-end sm:items-center">
        <img
          src="/images/glasses-hero.jpg"
          alt="فریم‌های عینک طبی و آفتابی دست‌ساز روی سنگ تراورتن"
          className="absolute inset-0 w-full h-full object-cover object-left"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-l from-[#F6F5F1]/96 via-[#F6F5F1]/84 to-[#F6F5F1]/18"
        />
        <div className="relative z-10 w-full p-5 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-xl">
            <div className="text-xs font-semibold text-[#0F5C4D] mb-1.5">
              {formatFaNumber(GLASSES_FRAMES.length)} فریم استاندارد · تست مجازی
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#161715] tracking-tight">
              راهنمای کامل انتخاب عینک طبی و آفتابی
            </h1>
            <p className="text-xs sm:text-sm text-[#4A4C47] mt-2 leading-relaxed">
              فیلتر ضخامت فریم و پهنای صورت، مقایسه کنارهم و تست مجازی مستقیم روی عکس چهره اسکن‌شده شما.
            </p>
          </div>

          {!detectedShape && (
            <button
              type="button"
              onClick={onStartScan}
              className="self-start sm:self-auto min-h-[44px] sm:min-h-[42px] px-4 py-2 rounded-xl bg-[#0F5C4D] hover:bg-[#126D5B] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-4 h-4" />
              <span>تشخیص فرم صورت با دوربین</span>
            </button>
          )}
        </div>
      </section>

      {/* Face Shape Selector (Horizontally scrollable on mobile for frictionless UX) */}
      <section className="atelier-card rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="text-xs font-semibold text-[#555650]">
            انتخاب فرم صورت
            {detectedShape ? ` · فرم تشخیص‌داده‌شده شما: ${FACE_SHAPES[detectedShape].nameFa}` : ""}
          </div>
          {detectedShape && selectedShape !== detectedShape && (
            <button
              type="button"
              onClick={() => setSelectedShape(detectedShape)}
              className="min-h-[36px] px-2 text-xs font-semibold text-[#0F5C4D] hover:underline cursor-pointer whitespace-nowrap"
            >
              بازگشت به فرم صورت من
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap">
          {FACE_SHAPE_ORDER.map((id) => {
            const active = selectedShape === id;
            const isUser = detectedShape === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedShape(id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-[#0F5C4D] text-white shadow-xs"
                    : "bg-[#F3F1EC] text-[#2D2F2B] hover:bg-[#E7E3DA]"
                }`}
              >
                {FACE_SHAPES[id].nameFa}
                {isUser ? " (شما)" : ""}
              </button>
            );
          })}
        </div>
      </section>

      {/* Personalized AI Eyewear Prescription */}
      {showAiPersonal && aiGlassesGuide && (
        <section className="bg-white rounded-3xl border border-[#0F5C4D]/30 p-5 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFEFEA]">
            <div>
              <div className="text-xs text-[#0F5C4D] font-semibold mb-1">
                پیشنهاد اختصاصی بر اساس اسکن دوربین شما
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#141513]">
                بهترین فریم‌های عینک برای چهره {shapeMeta.nameFa} شما
              </h2>
            </div>

            {aiGlassesGuide.opticianSummary && (
              <button
                type="button"
                onClick={() => handleCopy("ai-optician", aiGlassesGuide.opticianSummary)}
                className="self-start sm:self-auto min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F2F2EE] hover:bg-[#E7E7E1] text-[#141513] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedId === "ai-optician" ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#0F5C4D]" />
                    <span>کپی شد</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>کپی راهنمای عینک‌سازی</span>
                  </>
                )}
              </button>
            )}
          </div>

          {aiGlassesGuide.opticianSummary && (
            <div className="p-4 rounded-2xl bg-[#F7F7F5] text-sm text-[#2D2F2B] leading-relaxed">
              <span className="font-semibold text-[#141513]">راهنمای خرید برای عینک‌سازی: </span>
              {aiGlassesGuide.opticianSummary}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {aiGlassesGuide.recommendedFrames.map((frame, idx) => (
              <article
                key={`${frame.frameKey}-${idx}`}
                className="flex flex-col sm:flex-row items-start gap-4 pb-5 border-b border-[#EFEFEA] last:border-b-0 md:[&:nth-last-child(2):nth-child(odd)]:border-b-0"
              >
                <div className="shrink-0 p-3 rounded-2xl bg-[#F7F7F5] border border-[#EFEFEA] w-full sm:w-28 flex items-center justify-center">
                  <GlassesDiagram
                    frameKey={frame.frameKey}
                    active={idx === 0}
                    className="w-24 h-14"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-base font-bold text-[#141513]">{frame.name}</h3>
                    <span className="text-xs font-mono tabular-nums font-semibold text-[#0F5C4D] shrink-0">
                      تناسب {formatFaNumber(frame.matchPercent)}٪
                    </span>
                  </div>
                  <div className="text-xs text-[#575854]">{frame.usageType}</div>
                  <p className="text-sm text-[#3F413C] leading-relaxed">{frame.whyItWorks}</p>
                  <div className="text-xs text-[#575854] pt-1 leading-relaxed flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <span className="font-semibold text-[#141513]">سایز و پل بینی: </span>
                      {frame.sizeAndBridgeTip}
                    </span>
                    {canTryOn && (
                      <button
                        type="button"
                        onClick={() => {
                          setFrameScale(1.0);
                          setFrameOffsetY(0);
                          setTryOnKey(frame.frameKey);
                        }}
                        className="text-xs font-semibold text-[#0F5C4D] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>تست روی عکس</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Comparison Tray */}
      {compareItems.length > 0 && (
        <section className="bg-white rounded-3xl border border-[#0F5C4D]/35 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#141513]">
              <Scale className="w-4 h-4 text-[#0F5C4D]" />
              <span>مقایسه فریم‌ها ({formatFaNumber(compareItems.length)} از ۳)</span>
            </div>
            <button
              type="button"
              onClick={() => setCompareKeys([])}
              className="min-h-[40px] px-2 text-xs font-semibold text-[#575854] hover:text-[#141513] cursor-pointer"
            >
              پاک‌سازی مقایسه
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm min-w-[540px]">
              <thead>
                <tr className="border-b border-[#EFEFEA] text-[#6B6D67]">
                  <th className="py-2 pl-4 font-medium w-28">شاخص</th>
                  {compareItems.map((item) => (
                    <th key={item.key} className="py-2 px-3 font-bold text-[#141513]">
                      <div className="flex items-center justify-between gap-2">
                        <span>{item.nameFa}</span>
                        <button
                          type="button"
                          onClick={() => toggleCompare(item.key)}
                          aria-label={`حذف ${item.nameFa}`}
                          className="p-1 text-[#8E9189] hover:text-[#991B1B] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEA] text-[#2D2F2B]">
                <tr>
                  <td className="py-2.5 pl-4 text-[#6B6D67]">طرح فریم</td>
                  {compareItems.map((item) => (
                    <td key={item.key} className="py-2.5 px-3">
                      <GlassesDiagram frameKey={item.key} active={item.bestFor.includes(selectedShape)} className="w-20 h-12" />
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pl-4 text-[#6B6D67]">تطابق با {shapeMeta.nameFa}</td>
                  {compareItems.map((item) => (
                    <td key={item.key} className="py-2.5 px-3 font-mono tabular-nums font-bold text-[#0F5C4D]">
                      {formatFaNumber(getFrameMatchScore(item, selectedShape))}٪
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pl-4 text-[#6B6D67]">کاربری / ضخامت</td>
                  {compareItems.map((item) => (
                    <td key={item.key} className="py-2.5 px-3">
                      {item.usageLabelFa} · {item.thicknessLabelFa}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pl-4 text-[#6B6D67]">عدسی / پل / دسته</td>
                  {compareItems.map((item) => (
                    <td key={item.key} className="py-2.5 px-3 font-mono tabular-nums text-xs">
                      {item.lensWidthMm} · {item.bridgeMm} · {item.templeMm}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pl-4 text-[#6B6D67]">پهنای صورت مناسب</td>
                  {compareItems.map((item) => (
                    <td key={item.key} className="py-2.5 px-3">{item.widthLabelFa}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Curated Filterable Eyewear Catalog */}
      <section className="atelier-card rounded-3xl p-5 sm:p-7 space-y-6">
        <div className="space-y-4 pb-5 border-b border-[#EFEFEA]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#141513]">
                کاتالوگ فریم‌های عینک برای فرم صورت {shapeMeta.nameFa}
              </h2>
              <p className="text-xs sm:text-sm text-[#575854] mt-1 tabular-nums">
                نمایش {formatFaNumber(filteredFrames.length)} فریم از {formatFaNumber(GLASSES_FRAMES.length)} الگوی اپتومتری
                {!canTryOn ? " · برای تست روی عکس واقعی خود، ابتدا یک اسکن انجام دهید" : ""}
              </p>
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-[#8E9189] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجوی نام فریم یا سبک..."
                className="w-full min-h-[42px] pr-9 pl-3 rounded-xl bg-[#F7F7F5] border border-[#E5E5E0] text-sm text-[#141513] placeholder:text-[#8E9189] focus:outline-none focus:border-[#0F5C4D]"
              />
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center gap-3 flex-wrap">
            {/* Usage filter */}
            <div
              role="radiogroup"
              aria-label="فیلتر نوع عینک"
              className="grid grid-cols-3 gap-1 p-1 bg-[#F2F2EE] rounded-xl"
            >
              {(
                [
                  { id: "all", label: "همه" },
                  { id: "optical", label: "طبی" },
                  { id: "sun", label: "آفتابی" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={usageFilter === opt.id}
                  onClick={() => setUsageFilter(opt.id)}
                  className={`min-h-[40px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    usageFilter === opt.id
                      ? "bg-white text-[#141513] shadow-xs"
                      : "text-[#575854] hover:text-[#141513]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Frame Weight filter */}
            <div
              role="radiogroup"
              aria-label="فیلتر ضخامت فریم"
              className="grid grid-cols-4 gap-1 p-1 bg-[#F2F2EE] rounded-xl"
            >
              {(
                [
                  { id: "all", label: "هر ضخامتی" },
                  { id: "minimal", label: "ظریف" },
                  { id: "medium", label: "متوسط" },
                  { id: "bold", label: "ضخیم" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={weightFilter === opt.id}
                  onClick={() => setWeightFilter(opt.id)}
                  className={`min-h-[40px] px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    weightFilter === opt.id
                      ? "bg-white text-[#141513] shadow-xs"
                      : "text-[#575854] hover:text-[#141513]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Width select & compatibility */}
            <div className="flex flex-wrap items-center gap-2 lg:mr-auto">
              <select
                value={widthFilter}
                onChange={(e) => setWidthFilter(e.target.value as "all" | GlassesWidthFilter)}
                aria-label="عرض صورت مناسب"
                className="min-h-[40px] px-3 rounded-xl bg-[#F2F2EE] border border-transparent text-xs font-medium text-[#2D2F2B] cursor-pointer focus:outline-none focus:border-[#0F5C4D]"
              >
                <option value="all">پهنای صورت: همه</option>
                <option value="narrow">صورت باریک</option>
                <option value="medium">صورت متوسط</option>
                <option value="wide">صورت پهن</option>
              </select>

              <button
                type="button"
                onClick={() => setShowOnlyRecommended((v) => !v)}
                className={`min-h-[40px] px-3 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  showOnlyRecommended
                    ? "bg-[#F2F2EE] text-[#2D2F2B] hover:bg-[#E7E7E1]"
                    : "bg-[#0F5C4D] text-white"
                }`}
              >
                {showOnlyRecommended ? "نمایش همه حتی نامناسب‌ها" : "فقط فریم‌های سازگار"}
              </button>
            </div>
          </div>
        </div>

        {filteredFrames.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-[#575854]">فریمی با این ترکیب فیلتر پیدا نشد.</p>
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[40px] px-4 rounded-xl bg-[#F2F2EE] hover:bg-[#E7E7E1] text-xs font-semibold text-[#141513] cursor-pointer"
            >
              بازنشانی فیلترها
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-7">
            {filteredFrames.map((frame) => {
              const score = getFrameMatchScore(frame, selectedShape);
              const isTopPick = frame.bestFor.includes(selectedShape);
              const isAvoid = frame.avoidFor.includes(selectedShape);
              const isCompared = compareKeys.includes(frame.key);
              const benefitText = isAvoid
                ? frame.avoidReason?.[selectedShape] || "تضاد هندسی مناسبی با این فرم صورت ندارد."
                : frame.shapeBenefit[selectedShape] || frame.description;

              return (
                <article
                  key={frame.key}
                  className="flex flex-col sm:flex-row items-start gap-4 pb-6 border-b border-[#ECE9E2] last:border-b-0 md:[&:nth-last-child(2):nth-child(odd)]:border-b-0"
                >
                  <div className="shrink-0 p-3 rounded-2xl bg-[#F6F5F1] border border-[#ECE9E2] w-full sm:w-28 flex flex-col items-center justify-center gap-2.5">
                    <GlassesDiagram
                      frameKey={frame.key}
                      active={isTopPick}
                      className="w-24 h-14"
                    />
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#161715]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#5C3A21]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#9C7A3C]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#0F5C4D]" />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#555650]">
                          <span
                            className={
                              isAvoid
                                ? "font-semibold text-[#991B1B]"
                                : isTopPick
                                  ? "font-semibold text-[#0F5C4D]"
                                  : ""
                            }
                          >
                            {isAvoid ? "کمتر مناسب" : isTopPick ? "پیشنهاد اول" : "گزینه مناسب"}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{frame.usageLabelFa}</span>
                          <span aria-hidden="true">·</span>
                          <span>{frame.thicknessLabelFa}</span>
                        </div>
                        <span
                          className={`text-xs font-mono tabular-nums font-bold shrink-0 ${
                            isAvoid ? "text-[#991B1B]" : "text-[#0F5C4D]"
                          }`}
                        >
                          {formatFaNumber(score)}٪
                        </span>
                      </div>
                      <div className="h-1 w-full rounded-full bg-[#EFECE6] overflow-hidden mb-2">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isAvoid ? "bg-[#DC2626]/65" : isTopPick ? "bg-[#0F5C4D]" : "bg-[#A87F43]"
                          }`}
                          style={{ width: `${Math.max(10, Math.min(100, score))}%` }}
                        />
                      </div>
                      <h3 className="text-base font-bold text-[#161715]">{frame.nameFa}</h3>
                      <div className="text-xs text-[#75766F] mt-0.5">
                        عدسی {frame.lensWidthMm} · پل {frame.bridgeMm} · {frame.styleVibeFa}
                      </div>
                    </div>

                    <p className="text-sm text-[#3F413C] leading-relaxed">{benefitText}</p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
                      {canTryOn && (
                        <button
                          type="button"
                          onClick={() => {
                            setFrameScale(1.0);
                            setFrameOffsetY(0);
                            setTryOnKey(frame.key);
                          }}
                          className="min-h-[40px] py-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5C4D] hover:underline cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>تست روی عکس من</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setDetailItem(frame)}
                        className="min-h-[40px] py-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#141513] hover:text-[#0F5C4D] cursor-pointer whitespace-nowrap"
                      >
                        <Info className="w-3.5 h-3.5" />
                        <span>مشخصات کامل</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopy(frame.key, buildCopyText(frame))}
                        className="min-h-[40px] py-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#575854] hover:text-[#0F5C4D] cursor-pointer whitespace-nowrap"
                      >
                        {copiedId === frame.key ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#0F5C4D]" />
                            <span>کپی شد</span>
                          </>
                        ) : (
                          <>
                            <Glasses className="w-3.5 h-3.5" />
                            <span>کپی مشخصات</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleCompare(frame.key)}
                        className={`min-h-[40px] py-1 inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                          isCompared ? "text-[#0F5C4D] font-semibold" : "text-[#575854] hover:text-[#141513]"
                        }`}
                      >
                        <Scale className="w-3.5 h-3.5" />
                        <span>{isCompared ? "در مقایسه" : "مقایسه"}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Frames to avoid */}
        {showOnlyRecommended && avoidList.length > 0 && (
          <div className="pt-5 border-t border-[#EFEFEA]">
            <h3 className="text-sm font-bold text-[#141513] mb-3">
              فریم‌هایی که برای صورت {shapeMeta.nameFa} کمتر توصیه می‌شوند
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {avoidList.map((item) => (
                <div key={item.key} className="flex items-start gap-2.5 text-sm text-[#575854]">
                  <X className="w-4 h-4 text-[#991B1B] shrink-0 mt-1" />
                  <div>
                    <span className="font-semibold text-[#2D2F2B]">{item.nameFa}: </span>
                    <span>
                      {item.avoidReason?.[selectedShape] ||
                        "تضاد هندسی مناسبی با زوایای این فرم صورت ایجاد نمی‌کند."}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Practical Fit & Sizing Principles */}
      <section className="atelier-card rounded-3xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-4 relative min-h-[200px] bg-[#ECE9E2]">
            <img
              src="/images/atelier-still-life.jpg"
              alt="فریم عینک لاک‌پشتی و کولیس اندازه‌گیری برنجی"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-8 p-5 sm:p-8 flex flex-col justify-center">
            <h2 className="text-base sm:text-lg font-extrabold text-[#161715] mb-5">
              سه اصل طلایی برای اطمینان از سایز درست عینک
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-1.5">
                <div className="text-xs font-bold tabular-nums text-[#A87F43]">۰۱. عرض فریم</div>
                <p className="text-sm text-[#3F413C] leading-relaxed">
                  عرض کل فریم باید هم‌اندازه یا کمی پهن‌تر از عریض‌ترین بخش صورت (گونه‌ها) باشد تا دسته‌ها شقیقه را فشار ندهند.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-bold tabular-nums text-[#A87F43]">۰۲. تراز خط ابرو</div>
                <p className="text-sm text-[#3F413C] leading-relaxed">
                  لبه بالایی فریم باید قوس طبیعی ابروها را دنبال کند و مردمک چشم نیز نزدیک مرکز عدسی قرار بگیرد.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-bold tabular-nums text-[#A87F43]">۰۳. پل بینی و گونه‌ها</div>
                <p className="text-sm text-[#3F413C] leading-relaxed">
                  هنگام لبخند زدن لبه پایینی عینک نباید به گونه‌ها بخورد و فریم هنگام خم شدن سر نباید سر بخورد.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Detail Sheet Modal */}
      {detailItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="glasses-detail-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setDetailItem(null)}
        >
          <div
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-2xl bg-[#F7F7F5] border border-[#EFEFEA] shrink-0">
                  <GlassesDiagram
                    frameKey={detailItem.key}
                    active={detailItem.bestFor.includes(selectedShape)}
                    className="w-24 h-14"
                  />
                </div>
                <div>
                  <div className="text-xs font-mono tabular-nums font-semibold text-[#0F5C4D]">
                    تطابق {formatFaNumber(getFrameMatchScore(detailItem, selectedShape))}٪ با فرم {shapeMeta.nameFa}
                  </div>
                  <h2 id="glasses-detail-title" className="text-lg font-bold text-[#141513] mt-0.5">
                    {detailItem.nameFa}
                  </h2>
                  <div className="text-xs text-[#6B6D67] mt-0.5">
                    {detailItem.englishName} · {detailItem.usageLabelFa}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                aria-label="بستن"
                className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-[#F2F2EE] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-5 h-5 text-[#575854]" />
              </button>
            </div>

            <p className="text-sm text-[#3F413C] leading-relaxed">{detailItem.description}</p>

            <div className="grid grid-cols-3 gap-2 text-xs text-center">
              <div className="p-2.5 rounded-xl bg-[#F7F7F5]">
                <div className="text-[#6B6D67] mb-0.5">عرض عدسی</div>
                <div className="font-mono font-bold text-[#141513]">{detailItem.lensWidthMm}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F7F7F5]">
                <div className="text-[#6B6D67] mb-0.5">پل بینی</div>
                <div className="font-mono font-bold text-[#141513]">{detailItem.bridgeMm}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F7F7F5]">
                <div className="text-[#6B6D67] mb-0.5">طول دسته</div>
                <div className="font-mono font-bold text-[#141513]">{detailItem.templeMm}</div>
              </div>
            </div>

            <div className="space-y-2.5 text-sm border-t border-[#EFEFEA] pt-4">
              <div>
                <span className="font-semibold text-[#141513]">تناسب روی صورت: </span>
                <span className="text-[#3F413C]">{detailItem.bridgeAndFitTip}</span>
              </div>
              <div>
                <span className="font-semibold text-[#141513]">جنس و رنگ پیشنهادی: </span>
                <span className="text-[#3F413C]">{detailItem.materialAndColorTip}</span>
              </div>
              <div>
                <span className="font-semibold text-[#141513]">پهنای صورت مناسب: </span>
                <span className="text-[#3F413C]">{detailItem.widthLabelFa}</span>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
              {canTryOn && (
                <button
                  type="button"
                  onClick={() => {
                    const key = detailItem.key;
                    setDetailItem(null);
                    setFrameScale(1.0);
                    setFrameOffsetY(0);
                    setTryOnKey(key);
                  }}
                  className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  <span>تست روی عکس من</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleCopy(`modal-${detailItem.key}`, buildCopyText(detailItem))}
                className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#F2F2EE] hover:bg-[#E7E7E1] text-[#141513] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {copiedId === `modal-${detailItem.key}` ? (
                  <>
                    <Check className="w-4 h-4 text-[#0F5C4D]" />
                    <span>کپی شد</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>کپی برای عینک‌سازی</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Virtual Frame Try-On Modal (Real Client-Side SVG Overlay on User's Scanned Face) */}
      {tryOnKey && userImageDataUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تست مجازی فریم عینک روی عکس شما"
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setTryOnKey(null)}
        >
          <div
            className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-3xl max-h-[94vh] overflow-y-auto p-5 sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#141513]">
                  تست فریم: {GLASSES_FRAMES.find((f) => f.key === tryOnKey)?.nameFa}
                </h2>
                <p className="text-xs text-[#6B6D67]">
                  تراز خودکار روی نقاط چهره اسکن‌شده شما · اندازه و جایگاه قابل تنظیم است
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTryOnKey(null)}
                aria-label="بستن"
                className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-[#F2F2EE] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5 text-[#575854]" />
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
                      frameKey={tryOnKey}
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
                  {FRAME_COLORS.map((c) => (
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
                    const active = item.key === tryOnKey;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setTryOnKey(item.key)}
                        className={`shrink-0 p-2 rounded-xl border transition-colors cursor-pointer flex flex-col items-center gap-1 min-w-[78px] ${
                          active
                            ? "border-[#0F5C4D] bg-[#F4F8F6]"
                            : "border-[#E5E5E0] bg-white hover:bg-[#F7F7F5]"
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
      )}
    </div>
  );
}
