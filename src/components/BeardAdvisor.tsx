import { useEffect, useMemo, useState } from "react";
import {
  Camera,
  Check,
  Copy,
  Info,
  Scale,
  Scissors,
  Search,
  X,
} from "lucide-react";
import {
  BEARD_STYLES,
  BeardDensityNeeded,
  BeardLengthCategory,
  BEARD_CATEGORIES,
  BeardCategoryId,
  BeardStyleCatalogItem,
  getBeardMatchScore,
} from "../data/beardStyles";
import { FACE_SHAPES, FACE_SHAPE_ORDER, formatFaNumber } from "../data/faceShapes";
import { AiBeardGuide, BeardStyleKey, FaceShapeId } from "../types/face";
import { BeardDiagram } from "./BeardDiagram";
import { ResponsiveMedia } from "./ResponsiveMedia";
import { StyleSearchChip } from "./StyleSearchChip";

interface BeardAdvisorProps {
  detectedShape: FaceShapeId | null;
  aiBeardGuide: AiBeardGuide | null;
  onStartScan: () => void;
}

type SortMode = "match" | "easy" | "length";

const LENGTH_ORDER: Record<BeardLengthCategory, number> = {
  clean: 0,
  short: 1,
  medium: 2,
  long: 3,
};

export function BeardAdvisor({
  detectedShape,
  aiBeardGuide,
  onStartScan,
}: BeardAdvisorProps) {
  const [selectedShape, setSelectedShape] = useState<FaceShapeId>(detectedShape ?? "oval");
  const [categoryFilter, setCategoryFilter] = useState<"all" | BeardCategoryId>("all");
  const [lengthFilter, setLengthFilter] = useState<"all" | BeardLengthCategory>("all");
  const [densityFilter, setDensityFilter] = useState<"all" | BeardDensityNeeded>("all");
  const [sortMode, setSortMode] = useState<SortMode>("match");
  const [searchQuery, setSearchQuery] = useState("");
  const [showOnlyRecommended, setShowOnlyRecommended] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [compareKeys, setCompareKeys] = useState<BeardStyleKey[]>([]);
  const [detailItem, setDetailItem] = useState<BeardStyleCatalogItem | null>(null);
  const [showFullArchive, setShowFullArchive] = useState(false);

  useEffect(() => {
    if (detectedShape) {
      setSelectedShape(detectedShape);
    }
  }, [detectedShape]);

  const shapeMeta = FACE_SHAPES[selectedShape];
  const showAiPersonal = Boolean(aiBeardGuide && detectedShape === selectedShape);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BEARD_STYLES.filter((item) => {
      if (showOnlyRecommended && item.avoidFor.includes(selectedShape)) return false;
      if (categoryFilter !== "all" && item.categoryId !== categoryFilter) return false;
      if (lengthFilter !== "all" && item.lengthCategory !== lengthFilter) return false;
      if (densityFilter !== "all" && item.densityNeeded !== densityFilter) return false;
      if (q) {
        const hay = `${item.nameFa} ${item.englishName} ${item.categoryLabelFa} ${item.keywords.join(" ")} ${item.styleVibeFa} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortMode === "easy") {
        if (a.maintenanceScore !== b.maintenanceScore) return a.maintenanceScore - b.maintenanceScore;
        return getBeardMatchScore(b, selectedShape) - getBeardMatchScore(a, selectedShape);
      }
      if (sortMode === "length") {
        return LENGTH_ORDER[a.lengthCategory] - LENGTH_ORDER[b.lengthCategory];
      }
      return getBeardMatchScore(b, selectedShape) - getBeardMatchScore(a, selectedShape);
    });
  }, [selectedShape, categoryFilter, lengthFilter, densityFilter, searchQuery, showOnlyRecommended, sortMode]);

  const avoidList = useMemo(
    () => BEARD_STYLES.filter((item) => item.avoidFor.includes(selectedShape)),
    [selectedShape]
  );

  const compareItems = useMemo(
    () =>
      compareKeys
        .map((k) => BEARD_STYLES.find((b) => b.key === k))
        .filter((x): x is BeardStyleCatalogItem => Boolean(x)),
    [compareKeys]
  );

  const toggleCompare = (key: BeardStyleKey) => {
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

  const buildCopyText = (beard: BeardStyleCatalogItem) =>
    `مدل ${beard.nameFa} (${beard.englishName}) برای فرم صورت ${shapeMeta.nameFa}: گونه‌ها ${beard.cheeksMm}، چانه ${beard.chinMm}. سبیل: ${beard.mustacheRule}. خط گونه: ${beard.cheekLineRule}. خط گردن: ${beard.neckLineRule}.`;

  const resetFilters = () => {
    setCategoryFilter("all");
    setLengthFilter("all");
    setDensityFilter("all");
    setSearchQuery("");
    setSortMode("match");
    setShowOnlyRecommended(true);
  };

  return (
    <div className="space-y-6 animate-atelier-in">
      {/* Editorial Grooming Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#E4E0D8] bg-[#E8E4DC] min-h-[172px] sm:min-h-[200px] flex items-end sm:items-center">
        <ResponsiveMedia
          group="banner"
          itemKey="beard_hero"
          fallbackSrc="/images/beard-hero.jpg"
          alt="پرتره مدل ریش کوتاه مربعی مرتب در استودیو"
          pictureClassName="absolute inset-0 w-full h-full block"
          imgClassName="w-full h-full object-cover object-left"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-l from-[#F6F5F1]/97 via-[#F6F5F1]/92 to-[#F6F5F1]/80 sm:via-[#F6F5F1]/84 sm:to-[#F6F5F1]/18"
        />
        <div className="relative z-10 w-full p-5 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-xl">
            <div className="text-xs font-semibold text-[#0F5C4D] mb-1.5">
              {formatFaNumber(BEARD_STYLES.length)} الگوی تخصصی · راهنمای آرایشگر
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#161715] tracking-tight">
              انتخاب تخصصی مدل ریش و سبیل
            </h1>
            <p className="text-xs sm:text-sm text-[#4A4C47] mt-2 leading-relaxed">
              از تراشیده تا بلند همراه با فیلتر تراکم ریش، مقایسه کنارهم و دستورالعمل دقیق برای آرایشگر.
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

      {/* Face shape selector */}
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

      {/* Personalized AI Beard Prescription Banner */}
      {showAiPersonal && aiBeardGuide && (
        <section className="bg-white rounded-3xl border border-[#0F5C4D]/30 p-5 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFEFEA]">
            <div>
              <div className="text-xs text-[#0F5C4D] font-semibold mb-1">
                پیشنهاد اختصاصی بر اساس اسکن دوربین شما
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#141513]">
                بهترین مدل‌های ریش برای چهره {shapeMeta.nameFa} شما
              </h2>
            </div>

            {aiBeardGuide.barberSummary && (
              <button
                type="button"
                onClick={() => handleCopy("ai-barber", aiBeardGuide.barberSummary)}
                className="self-start sm:self-auto min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F2F2EE] hover:bg-[#E7E7E1] text-[#141513] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedId === "ai-barber" ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#0F5C4D]" />
                    <span>کپی شد</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>کپی راهنمای آرایشگر</span>
                  </>
                )}
              </button>
            )}
          </div>

          {aiBeardGuide.barberSummary && (
            <div className="p-4 rounded-2xl bg-[#F7F7F5] text-sm text-[#2D2F2B] leading-relaxed">
              <span className="font-semibold text-[#141513]">دستورالعمل برای آرایشگر: </span>
              {aiBeardGuide.barberSummary}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {aiBeardGuide.recommendedBeards.map((item, idx) => (
              <div
                key={`${item.styleKey}-${idx}`}
                className="flex items-start gap-4 pb-5 border-b border-[#EFEFEA] last:border-b-0 md:[&:nth-last-child(2):nth-child(odd)]:border-b-0"
              >
                <div className="shrink-0 p-2 rounded-2xl bg-[#F7F7F5] border border-[#EFEFEA]">
                  <BeardDiagram
                    styleKey={item.styleKey}
                    active={idx === 0}
                    className="w-16 h-22"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-base font-bold text-[#141513]">{item.name}</h3>
                    <span className="text-xs font-mono tabular-nums font-semibold text-[#0F5C4D] shrink-0">
                      تناسب {formatFaNumber(item.matchPercent)}٪
                    </span>
                  </div>
                  <p className="text-sm text-[#3F413C] leading-relaxed">{item.whyItWorks}</p>
                  <div className="text-xs text-[#575854] space-y-1 pt-1">
                    <div>
                      <span className="font-semibold text-[#141513]">اندازه اصلاح: </span>
                      {item.trimSpec}
                    </div>
                    <div>
                      <span className="font-semibold text-[#141513]">خط گونه و گردن: </span>
                      {item.cheekAndNeckLine}
                    </div>
                  </div>
                </div>
              </div>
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
              <span>مقایسه کنارهم ({formatFaNumber(compareItems.length)} از ۳)</span>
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
                  <td className="py-2.5 pl-4 text-[#6B6D67]">پیش‌نمایش</td>
                  {compareItems.map((item) => (
                    <td key={item.key} className="py-2.5 px-3">
                      <BeardDiagram styleKey={item.key} active={item.bestFor.includes(selectedShape)} className="w-12 h-18" />
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pl-4 text-[#6B6D67]">تطابق با {shapeMeta.nameFa}</td>
                  {compareItems.map((item) => (
                    <td key={item.key} className="py-2.5 px-3 font-mono tabular-nums font-bold text-[#0F5C4D]">
                      {formatFaNumber(getBeardMatchScore(item, selectedShape))}٪
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pl-4 text-[#6B6D67]">طول گونه / چانه</td>
                  {compareItems.map((item) => (
                    <td key={item.key} className="py-2.5 px-3">
                      {item.cheeksMm} / {item.chinMm}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pl-4 text-[#6B6D67]">تراکم لازم</td>
                  {compareItems.map((item) => (
                    <td key={item.key} className="py-2.5 px-3">{item.densityLabelFa}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pl-4 text-[#6B6D67]">نگهداری / زمان رشد</td>
                  {compareItems.map((item) => (
                    <td key={item.key} className="py-2.5 px-3">
                      {item.maintenanceLevel} · {item.growthTimeFa}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Full Filterable Beard Catalog */}
      <section className="atelier-card rounded-3xl p-5 sm:p-7 space-y-6">
        <div className="space-y-4 pb-5 border-b border-[#EFEFEA]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#141513]">
                کاتالوگ کامل مدل‌های ریش برای صورت {shapeMeta.nameFa}
              </h2>
              <p className="text-xs sm:text-sm text-[#575854] mt-1 tabular-nums">
                {showFullArchive || filteredList.length <= 3
                  ? `نمایش ${formatFaNumber(filteredList.length)} مدل از ${formatFaNumber(BEARD_STYLES.length)} الگوی استاندارد`
                  : `نمایش ۳ انتخاب برتر از ${formatFaNumber(filteredList.length)} مدل`}
              </p>
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-[#8E9189] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجوی نام مدل یا سبک..."
                className="w-full min-h-[42px] pr-9 pl-3 rounded-xl bg-[#F7F7F5] border border-[#E5E5E0] text-sm text-[#141513] placeholder:text-[#8E9189] focus:outline-none focus:border-[#0F5C4D]"
              />
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center gap-3 flex-wrap">
            {/* Length filter */}
            <div
              role="radiogroup"
              aria-label="فیلتر بلندی ریش"
              className="grid grid-cols-5 gap-1 p-1 bg-[#F2F2EE] rounded-xl"
            >
              {(
                [
                  { id: "all", label: "همه" },
                  { id: "clean", label: "تراشیده" },
                  { id: "short", label: "کوتاه" },
                  { id: "medium", label: "متوسط" },
                  { id: "long", label: "بلند" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={lengthFilter === opt.id}
                  onClick={() => setLengthFilter(opt.id)}
                  className={`min-h-[40px] px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    lengthFilter === opt.id
                      ? "bg-white text-[#141513] shadow-xs"
                      : "text-[#575854] hover:text-[#141513]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Density filter */}
            <div
              role="radiogroup"
              aria-label="فیلتر تراکم ریش"
              className="grid grid-cols-4 gap-1 p-1 bg-[#F2F2EE] rounded-xl"
            >
              {(
                [
                  { id: "all", label: "هر تراکمی" },
                  { id: "low", label: "کم‌پشت" },
                  { id: "medium", label: "متوسط" },
                  { id: "high", label: "پرپشت" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={densityFilter === opt.id}
                  onClick={() => setDensityFilter(opt.id)}
                  className={`min-h-[40px] px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    densityFilter === opt.id
                      ? "bg-white text-[#141513] shadow-xs"
                      : "text-[#575854] hover:text-[#141513]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Sort & compatibility toggle */}
            <div className="flex flex-wrap items-center gap-2 lg:mr-auto">
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                aria-label="مرتب‌سازی مدل‌ها"
                className="min-h-[40px] px-3 rounded-xl bg-[#F2F2EE] border border-transparent text-xs font-medium text-[#2D2F2B] cursor-pointer focus:outline-none focus:border-[#0F5C4D]"
              >
                <option value="match">مرتب‌سازی: بیشترین تطابق</option>
                <option value="easy">مرتب‌سازی: نگهداری آسان‌تر</option>
                <option value="length">مرتب‌سازی: از کوتاه به بلند</option>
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
                {showOnlyRecommended ? "نمایش همه حتی نامناسب‌ها" : "فقط مدل‌های سازگار"}
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap">
          <button type="button" onClick={() => setCategoryFilter("all")} className={`min-h-[34px] px-3 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${categoryFilter === "all" ? "bg-[#161715] text-white" : "bg-[#F3F1EC] text-[#4A4C47]"}`}>همه ۳۰ مدل</button>
          {BEARD_CATEGORIES.map((cat) => (
            <button key={cat.id} type="button" onClick={() => setCategoryFilter(cat.id)} className={`min-h-[34px] px-3 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${categoryFilter === cat.id ? "bg-[#0F5C4D] text-white" : "bg-[#F3F1EC] text-[#4A4C47]"}`}>{cat.shortLabelFa}</button>
          ))}
        </div>

        {filteredList.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-[#575854]">
              مدلی با این ترکیب فیلتر پیدا نشد.
            </p>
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
            {(showFullArchive ? filteredList : filteredList.slice(0, 3)).map((beard, idx) => {
              const score = getBeardMatchScore(beard, selectedShape);
              const isTopPick = !beard.avoidFor.includes(selectedShape) && idx === 0;
              const isAltPick = !beard.avoidFor.includes(selectedShape) && (idx === 1 || idx === 2);
              const isAvoid = beard.avoidFor.includes(selectedShape);
              const isCompared = compareKeys.includes(beard.key);
              const benefitText = isAvoid
                ? beard.avoidReason?.[selectedShape] || "تناسب هندسی کمتری با این فرم صورت دارد."
                : beard.shapeBenefit[selectedShape] || beard.description;

              return (
                <article
                  key={beard.key}
                  className="flex items-start gap-4 pb-6 border-b border-[#ECE9E2] last:border-b-0 md:[&:nth-last-child(2):nth-child(odd)]:border-b-0"
                >
                  <div className="shrink-0 p-2 rounded-2xl bg-[#F6F5F1] border border-[#ECE9E2]">
                    <div className="w-16 h-24 sm:w-20 sm:h-28 flex items-center justify-center overflow-hidden rounded-xl">
                      <ResponsiveMedia
                        group="beard"
                        itemKey={beard.key}
                        alt={beard.nameFa}
                        imgClassName="w-full h-full object-cover rounded-xl"
                        fallback={
                          <BeardDiagram
                            styleKey={beard.key}
                            active={isTopPick}
                            className="w-16 h-24 sm:w-20 sm:h-28"
                          />
                        }
                      />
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
                            {isAvoid ? "کمتر مناسب" : isTopPick ? "انتخاب اول" : isAltPick ? "جایگزین مناسب" : "آرشیو"}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{beard.lengthLabelFa}</span>
                          <span aria-hidden="true">·</span>
                          <span>{beard.maintenanceLevel}</span>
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

                      <h3 className="text-base font-bold text-[#161715]">{beard.nameFa}</h3>
                      <div className="mt-1.5">
                        <StyleSearchChip
                          term={beard.englishName}
                          query={`${beard.englishName} beard`}
                        />
                      </div>
                      <div className="text-xs text-[#75766F] mt-1.5">
                        {beard.densityLabelFa} · رشد حدود {beard.growthTimeFa} · {beard.styleVibeFa}
                      </div>
                    </div>

                    <p className="text-sm text-[#3F413C] leading-relaxed">{benefitText}</p>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-[#F7F7F5]">
                        <div className="text-[#6B6D67] mb-0.5">طول گونه‌ها</div>
                        <div className="font-semibold text-[#141513]">{beard.cheeksMm}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#F7F7F5]">
                        <div className="text-[#6B6D67] mb-0.5">طول چانه</div>
                        <div className="font-semibold text-[#141513]">{beard.chinMm}</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setDetailItem(beard)}
                        className="min-h-[40px] py-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#141513] hover:text-[#0F5C4D] cursor-pointer whitespace-nowrap"
                      >
                        <Info className="w-3.5 h-3.5" />
                        <span>جزئیات کامل</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopy(beard.key, buildCopyText(beard))}
                        className="min-h-[40px] py-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5C4D] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        {copiedId === beard.key ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>کپی شد</span>
                          </>
                        ) : (
                          <>
                            <Scissors className="w-3.5 h-3.5" />
                            <span>کپی برای آرایشگر</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleCompare(beard.key)}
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

          {filteredList.length > 3 && (
            <div className="pt-4 border-t border-[#ECE9E2] flex justify-center">
              <button
                type="button"
                onClick={() => setShowFullArchive((v) => !v)}
                className="min-h-[42px] px-5 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E3DA] text-[#161715] text-xs font-bold cursor-pointer transition-colors"
              >
                {showFullArchive
                  ? "بستن آرشیو و نمایش فقط ۳ انتخاب برتر"
                  : `مشاهده سایر مدل‌های آرشیو (${formatFaNumber(filteredList.length - 3)} مدل دیگر)`}
              </button>
            </div>
          )}

        {/* Avoid Summary */}
        {showOnlyRecommended && avoidList.length > 0 && (
          <div className="pt-5 border-t border-[#EFEFEA]">
            <h3 className="text-sm font-bold text-[#141513] mb-3">
              مدل‌هایی که برای صورت {shapeMeta.nameFa} کمتر توصیه می‌شوند
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {avoidList.map((item) => (
                <div key={item.key} className="flex items-start gap-2.5 text-sm text-[#575854]">
                  <X className="w-4 h-4 text-[#991B1B] shrink-0 mt-1" />
                  <div>
                    <span className="font-semibold text-[#2D2F2B]">{item.nameFa}: </span>
                    <span>
                      {item.avoidReason?.[selectedShape] ||
                        "تناسب هندسی این فرم صورت را کمتر متعادل نشان می‌دهد."}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Detail Sheet Modal */}
      {detailItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="beard-detail-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setDetailItem(null)}
        >
          <div
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-4">
                <div className="p-2.5 rounded-2xl bg-[#F7F7F5] border border-[#EFEFEA] shrink-0 w-[84px] h-[116px] flex items-center justify-center overflow-hidden">
                  <ResponsiveMedia
                    group="beard"
                    itemKey={detailItem.key}
                    alt={detailItem.nameFa}
                    imgClassName="w-full h-full object-cover rounded-xl"
                    fallback={
                      <BeardDiagram
                        styleKey={detailItem.key}
                        active={detailItem.bestFor.includes(selectedShape)}
                        className="w-16 h-24"
                      />
                    }
                  />
                </div>
                <div>
                  <div className="text-xs font-mono tabular-nums font-semibold text-[#0F5C4D]">
                    تطابق {formatFaNumber(getBeardMatchScore(detailItem, selectedShape))}٪ با فرم {shapeMeta.nameFa}
                  </div>
                  <h2 id="beard-detail-title" className="text-lg font-bold text-[#141513] mt-0.5">
                    {detailItem.nameFa}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6D67] mt-1">
                    <StyleSearchChip
                      term={detailItem.englishName}
                      query={`${detailItem.englishName} beard`}
                      size="md"
                    />
                    <span>{detailItem.styleVibeFa}</span>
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

            <div className="space-y-3 text-sm border-t border-[#EFEFEA] pt-4">
              <div>
                <span className="font-semibold text-[#141513]">طول گونه‌ها: </span>
                <span className="text-[#3F413C]">{detailItem.cheeksMm}</span>
              </div>
              <div>
                <span className="font-semibold text-[#141513]">طول چانه: </span>
                <span className="text-[#3F413C]">{detailItem.chinMm}</span>
              </div>
              <div>
                <span className="font-semibold text-[#141513]">قانون سبیل: </span>
                <span className="text-[#3F413C]">{detailItem.mustacheRule}</span>
              </div>
              <div>
                <span className="font-semibold text-[#141513]">خط گونه: </span>
                <span className="text-[#3F413C]">{detailItem.cheekLineRule}</span>
              </div>
              <div>
                <span className="font-semibold text-[#141513]">خط گردن: </span>
                <span className="text-[#3F413C]">{detailItem.neckLineRule}</span>
              </div>
              <div>
                <span className="font-semibold text-[#141513]">ابزار مورد نیاز: </span>
                <span className="text-[#3F413C]">{detailItem.toolsFa}</span>
              </div>
              <div>
                <span className="font-semibold text-[#141513]">زمان رشد و تراکم: </span>
                <span className="text-[#3F413C]">{detailItem.growthTimeFa} · {detailItem.densityLabelFa}</span>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => handleCopy(`modal-${detailItem.key}`, buildCopyText(detailItem))}
                className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {copiedId === `modal-${detailItem.key}` ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>دستورالعمل آرایشگر کپی شد</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>کپی کامل برای آرایشگر</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => toggleCompare(detailItem.key)}
                className="min-h-[46px] px-4 rounded-xl bg-[#F2F2EE] hover:bg-[#E7E7E1] text-[#141513] text-sm font-semibold cursor-pointer"
              >
                {compareKeys.includes(detailItem.key) ? "حذف از مقایسه" : "افزودن به مقایسه"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
