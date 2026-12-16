import { useEffect, useState } from "react";
import { Camera, Check, Copy, Glasses, X } from "lucide-react";
import {
  GLASSES_FRAMES,
  getFramesForFaceShape,
} from "../data/glassesStyles";
import { FACE_SHAPES, FACE_SHAPE_ORDER, formatFaNumber } from "../data/faceShapes";
import { AiGlassesGuide, FaceShapeId } from "../types/face";
import { GlassesDiagram } from "./GlassesDiagram";

interface GlassesAdvisorProps {
  detectedShape: FaceShapeId | null;
  aiGlassesGuide: AiGlassesGuide | null;
  onStartScan: () => void;
}

type UsageFilter = "all" | "optical" | "sun";

export function GlassesAdvisor({
  detectedShape,
  aiGlassesGuide,
  onStartScan,
}: GlassesAdvisorProps) {
  const [selectedShape, setSelectedShape] = useState<FaceShapeId>(detectedShape ?? "oval");
  const [usageFilter, setUsageFilter] = useState<UsageFilter>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (detectedShape) {
      setSelectedShape(detectedShape);
    }
  }, [detectedShape]);

  const shapeMeta = FACE_SHAPES[selectedShape];
  const { recommended, avoid } = getFramesForFaceShape(selectedShape);

  const filteredFrames =
    usageFilter === "all"
      ? recommended
      : recommended.filter((f) => f.usage === "both" || f.usage === usageFilter);

  const showAiPersonal = Boolean(aiGlassesGuide && detectedShape === selectedShape);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Ignore clipboard failures gracefully
    }
  };

  return (
    <div className="space-y-7">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#141513] tracking-tight">
            راهنمای تخصصی انتخاب عینک
          </h1>
          <p className="text-sm text-[#575854] mt-1.5">
            انتخاب علمی فریم عینک طبی و آفتابی، عرض عدسی و فرم پل بینی متناسب با هندسه صورت شما
          </p>
        </div>

        {!detectedShape && (
          <button
            type="button"
            onClick={onStartScan}
            className="self-start sm:self-auto min-h-[42px] px-4 py-2 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Camera className="w-4 h-4" />
            <span>تشخیص فرم صورت من با دوربین</span>
          </button>
        )}
      </div>

      {/* Face Shape Selector */}
      <section className="bg-white rounded-3xl border border-[#E5E5E0] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="text-xs font-semibold text-[#575854]">
            انتخاب فرم صورت
            {detectedShape ? ` · فرم تشخیص‌داده‌شده شما: ${FACE_SHAPES[detectedShape].nameFa}` : ""}
          </div>
          {detectedShape && selectedShape !== detectedShape && (
            <button
              type="button"
              onClick={() => setSelectedShape(detectedShape)}
              className="min-h-[40px] px-2 text-xs font-semibold text-[#0F5C4D] hover:underline cursor-pointer whitespace-nowrap"
            >
              بازگشت به فرم صورت من
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FACE_SHAPE_ORDER.map((id) => {
            const active = selectedShape === id;
            const isUser = detectedShape === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedShape(id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-[#0F5C4D] text-white"
                    : "bg-[#F2F2EE] text-[#2D2F2B] hover:bg-[#E7E7E1]"
                }`}
              >
                {FACE_SHAPES[id].nameFa}
                {isUser ? " (شما)" : ""}
              </button>
            );
          })}
        </div>
      </section>

      {/* Personalized AI Eyewear Prescription (when viewing scanned face shape) */}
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
                  <div className="text-xs text-[#575854] pt-1 leading-relaxed">
                    <span className="font-semibold text-[#141513]">نکته سایز و پل بینی: </span>
                    {frame.sizeAndBridgeTip}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Curated Eyewear Catalog for Selected Shape */}
      <section className="bg-white rounded-3xl border border-[#E5E5E0] p-5 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EFEFEA]">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#141513]">
              فریم‌های عینک مناسب فرم صورت {shapeMeta.nameFa}
            </h2>
            <p className="text-xs sm:text-sm text-[#575854] mt-1">
              فیلتر بر اساس کاربری طبی یا آفتابی همراه با راهنمای سایز عدسی و جنس فریم
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="فیلتر نوع عینک"
            className="grid grid-cols-3 gap-1 p-1 bg-[#F2F2EE] rounded-xl shrink-0"
          >
            {(
              [
                { id: "all", label: "همه" },
                { id: "optical", label: "طبی" },
                { id: "sun", label: "آفتابی" },
              ] as const
            ).map((opt) => {
              const active = usageFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setUsageFilter(opt.id)}
                  className={`min-h-[44px] sm:min-h-[40px] px-3.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-white text-[#141513] shadow-xs"
                      : "text-[#575854] hover:text-[#141513]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-7">
          {filteredFrames.map((frame) => {
            const isTopPick = frame.bestFor.includes(selectedShape);
            const benefitText = frame.shapeBenefit[selectedShape] || frame.description;
            const copyText = `فریم ${frame.nameFa} برای فرم صورت ${shapeMeta.nameFa} (${frame.usageLabelFa}) — ${frame.lensSizeGuide}. ${frame.bridgeAndFitTip}`;

            return (
              <article
                key={frame.key}
                className="flex flex-col sm:flex-row items-start gap-4 pb-6 border-b border-[#EFEFEA] last:border-b-0 md:[&:nth-last-child(2):nth-child(odd)]:border-b-0"
              >
                <div className="shrink-0 p-3 rounded-2xl bg-[#F7F7F5] border border-[#EFEFEA] w-full sm:w-28 flex items-center justify-center">
                  <GlassesDiagram
                    frameKey={frame.key}
                    active={isTopPick}
                    className="w-24 h-14"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-2.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#575854] mb-1">
                      <span className={isTopPick ? "font-semibold text-[#0F5C4D]" : ""}>
                        {isTopPick ? "پیشنهاد اول" : "گزینه مناسب"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{frame.usageLabelFa}</span>
                      <span aria-hidden="true">·</span>
                      <span>{frame.thicknessLabelFa}</span>
                    </div>
                    <h3 className="text-base font-bold text-[#141513]">{frame.nameFa}</h3>
                  </div>

                  <p className="text-sm text-[#3F413C] leading-relaxed">{benefitText}</p>

                  <div className="p-3 rounded-xl bg-[#F7F7F5] text-xs space-y-1.5 leading-relaxed">
                    <div>
                      <span className="font-semibold text-[#141513]">ابعاد پیشنهادی: </span>
                      <span className="text-[#3F413C]">{frame.lensSizeGuide}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#141513]">تناسب روی صورت: </span>
                      <span className="text-[#3F413C]">{frame.bridgeAndFitTip}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#141513]">جنس و رنگ: </span>
                      <span className="text-[#3F413C]">{frame.materialAndColorTip}</span>
                    </div>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => handleCopy(frame.key, copyText)}
                      className="min-h-[40px] py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5C4D] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      {copiedId === frame.key ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>مشخصات فریم کپی شد</span>
                        </>
                      ) : (
                        <>
                          <Glasses className="w-3.5 h-3.5" />
                          <span>کپی مشخصات برای خرید عینک</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Frames to avoid */}
        {avoid.length > 0 && (
          <div className="pt-4 border-t border-[#EFEFEA]">
            <h3 className="text-sm font-bold text-[#141513] mb-3">
              فریم‌هایی که برای صورت {shapeMeta.nameFa} کمتر توصیه می‌شوند
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {avoid.map((item) => (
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
      <section className="bg-white rounded-3xl border border-[#E5E5E0] p-5 sm:p-7">
        <h2 className="text-base sm:text-lg font-bold text-[#141513] mb-4">
          سه اصل طلایی برای اطمینان از سایز درست عینک
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-1.5">
            <div className="text-xs font-mono font-semibold text-[#0F5C4D]">۰۱. عرض فریم</div>
            <p className="text-sm text-[#3F413C] leading-relaxed">
              عرض کل فریم باید هم‌اندازه یا حداکثر کمی پهن‌تر از عریض‌ترین بخش صورت (گونه‌ها) باشد تا دسته‌ها شقیقه را فشار ندهند.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-mono font-semibold text-[#0F5C4D]">۰۲. تراز خط ابرو</div>
            <p className="text-sm text-[#3F413C] leading-relaxed">
              لبه بالایی فریم باید قوس طبیعی ابروها را دنبال کند و آن‌ها را به‌طور کامل نپوشاند؛ مردمک چشم نیز باید نزدیک مرکز عدسی قرار بگیرد.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-mono font-semibold text-[#0F5C4D]">۰۳. پل بینی و گونه‌ها</div>
            <p className="text-sm text-[#3F413C] leading-relaxed">
              هنگام لبخند زدن لبه پایینی عینک نباید به گونه‌ها برخورد کند و فریم هنگام خم شدن سر نباید از روی پل بینی سر بخورد.
            </p>
          </div>
        </div>
        <div className="mt-5 pt-4 border-t border-[#EFEFEA] text-xs text-[#6B6D67]">
          مجموعه مرجع شامل {formatFaNumber(GLASSES_FRAMES.length)} الگوی استاندارد فریم طبی و آفتابی با معیارهای سایزبندی اپتومتری.
        </div>
      </section>
    </div>
  );
}
