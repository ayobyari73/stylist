import { useEffect, useMemo, useState } from "react";
import { Camera, Check, Copy, Info, Scale, Scissors, Search, X } from "lucide-react";
import {
  HAIR_STYLES,
  HairLengthCategory,
  HairStyleCatalogItem,
  AnyHairCategoryId,
  MEN_HAIR_CATEGORIES,
  WOMEN_HAIR_CATEGORIES,
} from "../data/hairStyles";
import { FACE_SHAPES, FACE_SHAPE_ORDER, formatFaNumber } from "../data/faceShapes";
import {
  buildEffectiveStylistContext,
  HAIR_TEXTURE_OPTIONS,
  scoreHairstyleForContext,
} from "../lib/stylistEngine";
import {
  FaceShapeId,
  FacialMetrics,
  HairStyleKey,
  HairTextureType,
  StylePreference,
  UserProfile,
} from "../types/face";
import { HairDiagram } from "./HairDiagram";
import { ResponsiveMedia } from "./ResponsiveMedia";
import { StyleSearchChip } from "./StyleSearchChip";

interface HairStyleAdvisorProps {
  detectedShape: FaceShapeId | null;
  stylePreference: StylePreference;
  userProfile?: UserProfile | null;
  metrics?: FacialMetrics | null;
  onStartScan: () => void;
}

export function HairStyleAdvisor({
  detectedShape,
  stylePreference,
  userProfile = null,
  metrics = null,
  onStartScan,
}: HairStyleAdvisorProps) {
  const [selectedShape, setSelectedShape] = useState<FaceShapeId>(detectedShape ?? "oval");
  const [audienceFilter, setAudienceFilter] = useState<"all" | "male" | "female">(
    stylePreference === "male" ? "male" : stylePreference === "female" ? "female" : "all"
  );
  const [menCategoryFilter, setMenCategoryFilter] = useState<"all" | AnyHairCategoryId>("all");
  const [lengthFilter, setLengthFilter] = useState<"all" | HairLengthCategory>("all");
  const [textureFilter, setTextureFilter] = useState<"all" | HairTextureType>(
    userProfile?.hairTexture ?? "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [showOnlyRecommended, setShowOnlyRecommended] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [compareKeys, setCompareKeys] = useState<HairStyleKey[]>([]);
  const [detailItem, setDetailItem] = useState<HairStyleCatalogItem | null>(null);
  const [showFullArchive, setShowFullArchive] = useState(false);

  useEffect(() => {
    if (detectedShape) {
      setSelectedShape(detectedShape);
    }
  }, [detectedShape]);

  const shapeMeta = FACE_SHAPES[selectedShape];

  const effectiveProfile: UserProfile | null = useMemo(() => {
    if (textureFilter === "all") return userProfile;
    return {
      ...(userProfile ?? {
        name: "کاربر",
        age: 26,
        gender: audienceFilter === "female" ? "female" : "male",
      }),
      hairTexture: textureFilter,
    };
  }, [audienceFilter, textureFilter, userProfile]);

  const stylistCtx = useMemo(
    () => buildEffectiveStylistContext(selectedShape, metrics, effectiveProfile, null),
    [selectedShape, metrics, effectiveProfile]
  );

  const scoredStyles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return HAIR_STYLES.filter((item) => {
      if (item.audience === "child") return false;
      if (showOnlyRecommended && item.avoidFor.includes(selectedShape)) return false;
      if (audienceFilter === "male" && item.audience === "female") return false;
      if (audienceFilter === "female" && item.audience === "male") return false;
      if (menCategoryFilter !== "all" && item.categoryId !== menCategoryFilter) return false;
      if (lengthFilter !== "all" && item.lengthCategory !== lengthFilter) return false;
      if (
        !q &&
        textureFilter !== "all" &&
        item.hairTypes?.length &&
        !item.hairTypes.includes(textureFilter)
      ) {
        return false;
      }
      if (q) {
        const keywordsText = (item.keywords ?? []).join(" ");
        const hay = `${item.nameFa} ${item.englishName} ${item.categoryLabelFa ?? ""} ${keywordsText} ${item.texturesLabelFa} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
      .map((item) => scoreHairstyleForContext(item, stylistCtx))
      .sort((a, b) => b.score - a.score);
  }, [
    selectedShape,
    audienceFilter,
    menCategoryFilter,
    lengthFilter,
    textureFilter,
    searchQuery,
    showOnlyRecommended,
    stylistCtx,
  ]);

  const filteredStyles = useMemo(() => scoredStyles.map((s) => s.item), [scoredStyles]);

  const avoidList = useMemo(
    () =>
      HAIR_STYLES.filter((item) => {
        if (!item.avoidFor.includes(selectedShape)) return false;
        if (audienceFilter === "male" && item.audience === "female") return false;
        if (audienceFilter === "female" && item.audience === "male") return false;
        return true;
      }),
    [selectedShape, audienceFilter]
  );

  const compareItems = useMemo(
    () =>
      compareKeys
        .map((k) => HAIR_STYLES.find((h) => h.key === k))
        .filter((x): x is HairStyleCatalogItem => Boolean(x)),
    [compareKeys]
  );

  const toggleCompare = (key: HairStyleKey) => {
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

  const buildCopyText = (item: HairStyleCatalogItem) =>
    scoreHairstyleForContext(item, stylistCtx).barberCopyText;

  const resetFilters = () => {
    setAudienceFilter("all");
    setMenCategoryFilter("all");
    setLengthFilter("all");
    setTextureFilter("all");
    setSearchQuery("");
    setShowOnlyRecommended(true);
  };

  return (
    <div className="space-y-6 animate-atelier-in">
      {/* Editorial Hairstyle Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#E4E0D8] bg-[#E9E6E0] min-h-[172px] sm:min-h-[200px] flex items-end sm:items-center">
        <ResponsiveMedia
          group="banner"
          itemKey="hair_hero"
          fallbackSrc="/images/hair-hero.jpg"
          alt="پرتره مدل موی لایه‌ای مرتب با بافت طبیعی"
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
              {formatFaNumber(HAIR_STYLES.length)} مدل مو · مردانه، زنانه و عمومی
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#161715] tracking-tight">
              انتخاب تخصصی مدل مو و استایل
            </h1>
            <p className="text-xs sm:text-sm text-[#4A4C47] mt-2 leading-relaxed">
              فیلتر جنس مو و قد مو، مقایسه کنارهم و دستورالعمل دقیق حالت‌دهی برای آرایشگر.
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

      {/* Comparison Tray */}
      {compareItems.length > 0 && (
        <section className="bg-white rounded-3xl border border-[#0F5C4D]/35 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#141513]">
              <Scale className="w-4 h-4 text-[#0F5C4D]" />
              <span>مقایسه مدل‌های مو ({formatFaNumber(compareItems.length)} از ۳)</span>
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
                  <td className="py-2.5 pl-4 text-[#6B6D67]">سیلوئت</td>
                  {compareItems.map((item) => (
                    <td key={item.key} className="py-2.5 px-3">
                      <HairDiagram styleKey={item.key} active={item.bestFor.includes(selectedShape)} className="w-12 h-18" />
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pl-4 text-[#6B6D67]">تطابق با {shapeMeta.nameFa}</td>
                  {compareItems.map((item) => (
                    <td key={item.key} className="py-2.5 px-3 font-mono tabular-nums font-bold text-[#0F5C4D]">
                      {formatFaNumber(scoreHairstyleForContext(item, stylistCtx).score)}٪
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pl-4 text-[#6B6D67]">قد / جنس مو</td>
                  {compareItems.map((item) => (
                    <td key={item.key} className="py-2.5 px-3">
                      {item.lengthLabelFa} · {item.texturesLabelFa}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pl-4 text-[#6B6D67]">ناحیه حجم</td>
                  {compareItems.map((item) => (
                    <td key={item.key} className="py-2.5 px-3">{item.volumeZoneFa}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pl-4 text-[#6B6D67]">محصول پیشنهادی</td>
                  {compareItems.map((item) => (
                    <td key={item.key} className="py-2.5 px-3">{item.stylingProductFa}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Catalog */}
      <section className="atelier-card rounded-3xl p-5 sm:p-7 space-y-6">
        <div className="space-y-4 pb-5 border-b border-[#EFEFEA]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#141513]">
                کاتالوگ مدل‌های مو برای فرم صورت {shapeMeta.nameFa}
              </h2>
              <p className="text-xs sm:text-sm text-[#575854] mt-1 tabular-nums">
                {showFullArchive || filteredStyles.length <= 3
                  ? `نمایش ${formatFaNumber(filteredStyles.length)} مدل از ${formatFaNumber(HAIR_STYLES.length)} الگوی تخصصی`
                  : `نمایش ۳ انتخاب برتر از ${formatFaNumber(filteredStyles.length)} مدل`}
              </p>
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-[#8E9189] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجوی مدل مو یا جنس مو..."
                className="w-full min-h-[42px] pr-9 pl-3 rounded-xl bg-[#F7F7F5] border border-[#E5E5E0] text-sm text-[#141513] placeholder:text-[#8E9189] focus:outline-none focus:border-[#0F5C4D]"
              />
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center gap-3 flex-wrap">
            {/* Audience */}
            <div
              role="radiogroup"
              aria-label="فیلتر سبک"
              className="grid grid-cols-3 gap-1 p-1 bg-[#F2F2EE] rounded-xl"
            >
              {(
                [
                  { id: "all", label: "همه" },
                  { id: "male", label: "مردانه" },
                  { id: "female", label: "زنانه" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={audienceFilter === opt.id}
                  onClick={() => setAudienceFilter(opt.id)}
                  className={`min-h-[40px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    audienceFilter === opt.id
                      ? "bg-white text-[#141513] shadow-xs"
                      : "text-[#575854] hover:text-[#141513]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Length */}
            <div
              role="radiogroup"
              aria-label="فیلتر قد مو"
              className="grid grid-cols-4 gap-1 p-1 bg-[#F2F2EE] rounded-xl"
            >
              {(
                [
                  { id: "all", label: "همه" },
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

            <div className="flex flex-wrap items-center gap-2 lg:mr-auto">
              <select
                value={textureFilter}
                onChange={(e) => setTextureFilter(e.target.value as "all" | HairTextureType)}
                aria-label="جنس مو"
                className="min-h-[40px] px-3 rounded-xl bg-[#F2F2EE] border border-transparent text-xs font-medium text-[#2D2F2B] cursor-pointer focus:outline-none focus:border-[#0F5C4D]"
              >
                <option value="all">جنس مو: همه</option>
                {HAIR_TEXTURE_OPTIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.labelFa} ({t.code})
                  </option>
                ))}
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

          {audienceFilter === "female" ? (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap">
              <button type="button" onClick={() => setMenCategoryFilter("all")} className={`min-h-[36px] px-3 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${menCategoryFilter === "all" ? "bg-[#161715] text-white" : "bg-[#F3F1EC] text-[#4A4C47]"}`}>همه کتگوری‌های زنانه</button>
              {WOMEN_HAIR_CATEGORIES.map((cat) => (
                <button key={cat.id} type="button" onClick={() => setMenCategoryFilter(cat.id)} className={`min-h-[36px] px-3 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${menCategoryFilter === cat.id ? "bg-[#0F5C4D] text-white" : "bg-[#F3F1EC] text-[#4A4C47]"}`}>{cat.shortLabelFa}</button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap">
              <button
                type="button"
                onClick={() => setMenCategoryFilter("all")}
                className={`min-h-[36px] px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  menCategoryFilter === "all"
                    ? "bg-[#161715] text-white"
                    : "bg-[#F3F1EC] text-[#4A4C47] hover:bg-[#E7E3DA]"
                }`}
              >
                همه کتگوری‌های مردانه
              </button>
              {MEN_HAIR_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setMenCategoryFilter(cat.id)}
                  className={`min-h-[36px] px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    menCategoryFilter === cat.id
                      ? "bg-[#0F5C4D] text-white"
                      : "bg-[#F3F1EC] text-[#4A4C47] hover:bg-[#E7E3DA]"
                  }`}
                >
                  {cat.shortLabelFa}
                </button>
              ))}
            </div>
          )}
        </div>

        {filteredStyles.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-[#575854]">مدل مویی با این ترکیب فیلتر پیدا نشد.</p>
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
            {(showFullArchive ? scoredStyles : scoredStyles.slice(0, 3)).map((res, idx) => {
              const item = res.item;
              const score = res.score;
              const isTopPick = !item.avoidFor.includes(selectedShape) && idx === 0;
              const isAltPick = !item.avoidFor.includes(selectedShape) && (idx === 1 || idx === 2);
              const isAvoid = item.avoidFor.includes(selectedShape);
              const isCompared = compareKeys.includes(item.key);
              const benefitText = isAvoid
                ? item.avoidReason?.[selectedShape] || "توازن مناسبی با این فرم صورت ندارد."
                : res.tailoredActionFa;

              return (
                <article
                  key={item.key}
                  className="flex items-start gap-4 pb-6 border-b border-[#ECE9E2] last:border-b-0 md:[&:nth-last-child(2):nth-child(odd)]:border-b-0"
                >
                  <div className="shrink-0 p-2 rounded-2xl bg-[#F6F5F1] border border-[#ECE9E2]">
                    <div className="w-16 h-24 sm:w-20 sm:h-28 flex items-center justify-center overflow-hidden rounded-xl">
                      <ResponsiveMedia
                        group="hair"
                        itemKey={item.key}
                        alt={item.nameFa}
                        imgClassName="w-full h-full object-cover rounded-xl"
                        fallback={
                          <HairDiagram
                            styleKey={item.key}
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
                          <span>{item.categoryLabelFa ?? item.audienceLabelFa}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.lengthLabelFa}</span>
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
                      <h3 className="text-base font-bold text-[#161715]">{item.nameFa}</h3>
                      <div className="mt-1.5">
                        <StyleSearchChip
                          term={item.englishName}
                          query={`${item.englishName} haircut`}
                        />
                      </div>
                      <div className="text-xs text-[#75766F] mt-1.5">
                        {item.texturesLabelFa} · {item.maintenanceLevel}
                      </div>
                    </div>

                    <p className="text-sm text-[#3F413C] leading-relaxed">{benefitText}</p>

                    {item.vibeSeenAsFa && (
                      <div className="text-xs font-semibold text-[#0F5C4D] leading-relaxed">
                        {item.vibeSeenAsFa}
                      </div>
                    )}

                    <div className="text-xs text-[#575854] leading-relaxed">
                      <span className="font-semibold text-[#141513]">محصول حالت‌دهنده: </span>
                      <span>{item.stylingProductFa}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setDetailItem(item)}
                        className="min-h-[40px] py-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#141513] hover:text-[#0F5C4D] cursor-pointer whitespace-nowrap"
                      >
                        <Info className="w-3.5 h-3.5" />
                        <span>جزئیات کامل</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopy(item.key, buildCopyText(item))}
                        className="min-h-[40px] py-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5C4D] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        {copiedId === item.key ? (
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
                        onClick={() => toggleCompare(item.key)}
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

          {filteredStyles.length > 3 && (
            <div className="pt-4 border-t border-[#ECE9E2] flex justify-center">
              <button
                type="button"
                onClick={() => setShowFullArchive((v) => !v)}
                className="min-h-[42px] px-5 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E3DA] text-[#161715] text-xs font-bold cursor-pointer transition-colors"
              >
                {showFullArchive
                  ? "بستن آرشیو و نمایش فقط ۳ انتخاب برتر"
                  : `مشاهده سایر مدل‌های آرشیو (${formatFaNumber(filteredStyles.length - 3)} مدل دیگر)`}
              </button>
            </div>
          )}

        {showOnlyRecommended && avoidList.length > 0 && (
          <div className="pt-5 border-t border-[#EFEFEA]">
            <h3 className="text-sm font-bold text-[#141513] mb-3">
              مدل موهایی که برای صورت {shapeMeta.nameFa} کمتر توصیه می‌شوند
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

      {/* Detail Modal */}
      {detailItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="hair-detail-title"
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
                    group="hair"
                    itemKey={detailItem.key}
                    alt={detailItem.nameFa}
                    imgClassName="w-full h-full object-cover rounded-xl"
                    fallback={
                      <HairDiagram
                        styleKey={detailItem.key}
                        active={detailItem.bestFor.includes(selectedShape)}
                        className="w-16 h-24"
                      />
                    }
                  />
                </div>
                <div>
                  <div className="text-xs font-mono tabular-nums font-semibold text-[#0F5C4D]">
                    تطابق {formatFaNumber(scoreHairstyleForContext(detailItem, stylistCtx).score)}٪ با فرم {shapeMeta.nameFa}
                  </div>
                  <h2 id="hair-detail-title" className="text-lg font-bold text-[#141513] mt-0.5">
                    {detailItem.nameFa}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6D67] mt-1">
                    <StyleSearchChip
                      term={detailItem.englishName}
                      query={`${detailItem.englishName} haircut`}
                      size="md"
                    />
                    <span>{detailItem.categoryLabelFa ?? detailItem.audienceLabelFa}</span>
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

            {detailItem.vibeSeenAsFa && (
              <div className="p-3 rounded-xl bg-[#EDF4F2] border border-[#CBE0D9] text-xs font-bold text-[#0F5C4D]">
                {detailItem.vibeSeenAsFa}
              </div>
            )}

            <div className="space-y-2.5 text-sm border-t border-[#EFEFEA] pt-4">
              {detailItem.actionBrief?.lengthRangeOrAnchorFa && (
                <div>
                  <span className="font-semibold text-[#141513]">بالا و جلو (کف و سقف): </span>
                  <span className="text-[#3F413C]">{detailItem.actionBrief.lengthRangeOrAnchorFa}</span>
                </div>
              )}
              {detailItem.actionBrief?.sideFadeOrGuardFa && (
                <div>
                  <span className="font-semibold text-[#141513]">کنار و پشت سر: </span>
                  <span className="text-[#3F413C]">{detailItem.actionBrief.sideFadeOrGuardFa}</span>
                </div>
              )}
              <div>
                <span className="font-semibold text-[#141513]">دستورالعمل برای آرایشگر: </span>
                <span className="text-[#3F413C]">{detailItem.barberSpecFa}</span>
              </div>
              {detailItem.actionBrief?.dontDoFa && (
                <div className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] p-2.5 rounded-xl">
                  <strong>چی نزن؟ </strong>
                  {detailItem.actionBrief.dontDoFa}
                </div>
              )}
              <div>
                <span className="font-semibold text-[#141513]">جنس موی سازگار: </span>
                <span className="text-[#3F413C]">{detailItem.texturesLabelFa}</span>
              </div>
              <div>
                <span className="font-semibold text-[#141513]">محصول حالت‌دهنده: </span>
                <span className="text-[#3F413C]">{detailItem.stylingProductFa}</span>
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
                    <span>دستورالعمل کپی شد</span>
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
