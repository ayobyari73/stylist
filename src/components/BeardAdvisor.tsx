import { useEffect, useState } from "react";
import { Camera, Check, Copy, Scissors, X } from "lucide-react";
import {
  BEARD_STYLES,
  BeardLengthCategory,
  getBeardsForFaceShape,
} from "../data/beardStyles";
import { FACE_SHAPES, FACE_SHAPE_ORDER, formatFaNumber } from "../data/faceShapes";
import { AiBeardGuide, FaceShapeId } from "../types/face";
import { BeardDiagram } from "./BeardDiagram";

interface BeardAdvisorProps {
  detectedShape: FaceShapeId | null;
  aiBeardGuide: AiBeardGuide | null;
  onStartScan: () => void;
}

export function BeardAdvisor({
  detectedShape,
  aiBeardGuide,
  onStartScan,
}: BeardAdvisorProps) {
  const [selectedShape, setSelectedShape] = useState<FaceShapeId>(detectedShape ?? "oval");
  const [lengthFilter, setLengthFilter] = useState<"all" | BeardLengthCategory>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (detectedShape) {
      setSelectedShape(detectedShape);
    }
  }, [detectedShape]);

  const shapeMeta = FACE_SHAPES[selectedShape];
  const { recommended, avoid } = getBeardsForFaceShape(selectedShape);

  const filteredRecommended =
    lengthFilter === "all"
      ? recommended
      : recommended.filter((b) => b.lengthCategory === lengthFilter);

  const showAiPersonal = Boolean(aiBeardGuide && detectedShape === selectedShape);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Clipboard blocked in some embedded contexts; ignore gracefully
    }
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#141513] tracking-tight">
            پیشنهاد تخصصی مدل ریش
          </h1>
          <p className="text-sm text-[#575854] mt-1.5">
            انتخاب بهترین فرم ریش، طول میلی‌متری گونه‌ها و چانه، و خط گردن دقیق بر اساس هندسه صورت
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

      {/* Face shape selector */}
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

      {/* Personalized AI Beard Prescription Banner when viewing user's scanned shape */}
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

      {/* Curated Anthropometric Beard Catalog for Selected Shape */}
      <section className="bg-white rounded-3xl border border-[#E5E5E0] p-5 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EFEFEA]">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#141513]">
              مدل‌های ریش سازگار با فرم صورت {shapeMeta.nameFa}
            </h2>
            <p className="text-xs sm:text-sm text-[#575854] mt-1">
              فیلتر بر اساس بلندی دلخواه ریش همراه با اندازه دقیق اصلاح به میلی‌متر
            </p>
          </div>

          {/* Length filter segmented control */}
          <div
            role="radiogroup"
            aria-label="فیلتر بلندی ریش"
            className="grid grid-cols-4 gap-1 p-1 bg-[#F2F2EE] rounded-xl shrink-0"
          >
            {(
              [
                { id: "all", label: "همه" },
                { id: "short", label: "کوتاه" },
                { id: "medium", label: "متوسط" },
                { id: "long", label: "بلند" },
              ] as const
            ).map((opt) => {
              const active = lengthFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setLengthFilter(opt.id)}
                  className={`min-h-[44px] sm:min-h-[40px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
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

        {filteredRecommended.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#575854]">
            برای فرم صورت {shapeMeta.nameFa} در این بازه بلندی، مدل اصلی توصیه نشده است. فیلتر «همه» را انتخاب کنید تا بهترین گزینه‌ها نمایش داده شود.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-7">
            {filteredRecommended.map((beard) => {
              const isTopPick = beard.bestFor.includes(selectedShape);
              const benefitText = beard.shapeBenefit[selectedShape] || beard.description;
              const barberCopyText = `مدل ${beard.nameFa} برای فرم صورت ${shapeMeta.nameFa}: گونه‌ها ${beard.cheeksMm}، چانه ${beard.chinMm}. ${beard.cheekLineRule}. خط گردن: ${beard.neckLineRule}.`;

              return (
                <article
                  key={beard.key}
                  className="flex items-start gap-4 pb-6 border-b border-[#EFEFEA] last:border-b-0 md:[&:nth-last-child(2):nth-child(odd)]:border-b-0"
                >
                  <div className="shrink-0 p-2 rounded-2xl bg-[#F7F7F5] border border-[#EFEFEA]">
                    <BeardDiagram
                      styleKey={beard.key}
                      active={isTopPick}
                      className="w-16 h-24 sm:w-20 sm:h-28"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#575854] mb-1">
                        <span className={isTopPick ? "font-semibold text-[#0F5C4D]" : ""}>
                          {isTopPick ? "پیشنهاد اول" : "گزینه مناسب"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{beard.lengthLabelFa}</span>
                        <span aria-hidden="true">·</span>
                        <span>{beard.maintenanceLevel}</span>
                      </div>
                      <h3 className="text-base font-bold text-[#141513]">{beard.nameFa}</h3>
                    </div>

                    <p className="text-sm text-[#3F413C] leading-relaxed">{benefitText}</p>

                    <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                      <div className="p-2.5 rounded-xl bg-[#F7F7F5]">
                        <div className="text-[#6B6D67] mb-0.5">طول گونه‌ها</div>
                        <div className="font-semibold text-[#141513]">{beard.cheeksMm}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#F7F7F5]">
                        <div className="text-[#6B6D67] mb-0.5">طول چانه</div>
                        <div className="font-semibold text-[#141513]">{beard.chinMm}</div>
                      </div>
                    </div>

                    <div className="text-xs text-[#575854] space-y-1 leading-relaxed">
                      <div>
                        <span className="font-semibold text-[#2D2F2B]">خط گونه: </span>
                        {beard.cheekLineRule}
                      </div>
                      <div>
                        <span className="font-semibold text-[#2D2F2B]">خط گردن: </span>
                        {beard.neckLineRule}
                      </div>
                    </div>

                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => handleCopy(beard.key, barberCopyText)}
                        className="min-h-[40px] py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5C4D] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        {copiedId === beard.key ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>مشخصات اصلاح کپی شد</span>
                          </>
                        ) : (
                          <>
                            <Scissors className="w-3.5 h-3.5" />
                            <span>کپی مشخصات برای آرایشگر</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Styles to avoid for this face shape */}
        {avoid.length > 0 && (
          <div className="pt-4 border-t border-[#EFEFEA]">
            <h3 className="text-sm font-bold text-[#141513] mb-3">
              مدل‌هایی که برای صورت {shapeMeta.nameFa} کمتر توصیه می‌شوند
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {avoid.map((item) => (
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

        {/* Reference count footer note */}
        <div className="pt-3 border-t border-[#EFEFEA] text-xs text-[#6B6D67]">
          مجموعه مرجع شامل {formatFaNumber(BEARD_STYLES.length)} الگوی استاندارد طراحی ریش بر اساس نسبت طول به عرض صورت و زاویه استخوان فک.
        </div>
      </section>
    </div>
  );
}
