import { useEffect, useState } from "react";
import { ArrowRight, Check, Sparkles, X } from "lucide-react";
import { FACE_SHAPES, FACE_SHAPE_ORDER } from "../data/faceShapes";
import { FaceShapeId, StylePreference } from "../types/face";
import { ShapeDiagram } from "./ShapeDiagram";

interface QuickShapeModalProps {
  open: boolean;
  initialStyle: StylePreference;
  skipStyleStep?: boolean;
  onClose: () => void;
  onComplete: (shapeId: FaceShapeId, style: StylePreference) => void;
}

const SHAPE_PHOTOS: Partial<Record<FaceShapeId, string>> = {
  oval: "/images/shape-oval.jpg",
  round: "/images/shape-round.jpg",
  square: "/images/shape-square.jpg",
  oblong: "/images/shape-oblong.jpg",
  heart: "/images/shape-heart.jpg",
  diamond: "/images/shape-diamond.jpg",
  triangle: "/api/media/banner/shape_triangle/mobile.webp",
};

const STYLE_OPTIONS: { id: StylePreference; title: string; subtitle: string }[] = [
  {
    id: "male",
    title: "مردانه",
    subtitle: "پیشنهاد عینک، مدل ریش و مدل موی مردانه",
  },
  {
    id: "female",
    title: "زنانه",
    subtitle: "پیشنهاد عینک، مدل مو، ابرو و یقه لباس",
  },
  {
    id: "neutral",
    title: "عمومی",
    subtitle: "راهنمای ترکیبی و متعادل برای همه سبک‌ها",
  },
];

export function QuickShapeModal({
  open,
  initialStyle,
  skipStyleStep = false,
  onClose,
  onComplete,
}: QuickShapeModalProps) {
  const [step, setStep] = useState<1 | 2>(skipStyleStep ? 2 : 1);
  const [stylePref, setStylePref] = useState<StylePreference>(initialStyle);
  const [pickedShape, setPickedShape] = useState<FaceShapeId | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep(skipStyleStep ? 2 : 1);
    setStylePref(initialStyle);
    setPickedShape(null);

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
  }, [open, initialStyle, skipStyleStep, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-shape-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl border border-[#E4E0D8] p-4 sm:p-5 pb-safe shadow-2xl animate-atelier-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-[#DFDCD3] rounded-full mx-auto mb-3" />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5C4D] mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {skipStyleStep
                  ? "انتخاب سریع فرم صورت · بدون نیاز به دوربین"
                  : `گام ${step === 1 ? "۱" : "۲"} از ۲ · بدون نیاز به دوربین`}
              </span>
            </div>
            <h2 id="quick-shape-title" className="text-lg sm:text-xl font-extrabold text-[#161715]">
              {step === 1
                ? "نوع پیشنهادهای استایل خود را انتخاب کنید"
                : "کدام فرم صورت به شما نزدیک‌تر است؟"}
            </h2>
            <p className="text-xs sm:text-sm text-[#555650] mt-0.5">
              {step === 1
                ? "بر اساس این انتخاب، گزارش اختصاصی عینک، ریش و مو بلافاصله تنظیم می‌شود."
                : "با یک لمس، گزارش اختصاصی و ۳ پیشنهاد مناسب چهره شما بلافاصله باز می‌شود."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="min-h-[44px] min-w-[44px] rounded-xl text-[#555650] hover:bg-[#F3F1EC] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Bar */}
        <div className="h-1.5 w-full bg-[#EFECE6] rounded-full overflow-hidden mb-5">
          <div
            className="h-full bg-[#0F5C4D] rounded-full transition-all duration-300"
            style={{ width: step === 1 ? "50%" : "100%" }}
          />
        </div>

        {step === 1 ? (
          <div className="space-y-3">
            {STYLE_OPTIONS.map((opt) => {
              const active = stylePref === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setStylePref(opt.id);
                    setStep(2);
                  }}
                  className={`w-full p-4 rounded-2xl border text-right flex items-center justify-between gap-4 transition-all cursor-pointer ${
                    active
                      ? "border-[#0F5C4D] bg-[#EDF4F2]/60"
                      : "border-[#E4E0D8] bg-[#FBFBF9] hover:border-[#0F5C4D]/60 hover:bg-[#F6F5F1]"
                  }`}
                >
                  <div>
                    <div className="text-base font-bold text-[#161715]">{opt.title}</div>
                    <div className="text-xs text-[#555650] mt-0.5">{opt.subtitle}</div>
                  </div>
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                      active ? "bg-[#0F5C4D] text-white" : "border border-[#CFCAC0]"
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {FACE_SHAPE_ORDER.map((id) => {
                const meta = FACE_SHAPES[id];
                const photo = SHAPE_PHOTOS[id];
                const active = pickedShape === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setPickedShape(id);
                      onComplete(id, stylePref);
                    }}
                    className={`group rounded-2xl border overflow-hidden text-right transition-all cursor-pointer flex flex-col ${
                      active
                        ? "border-[#0F5C4D] ring-2 ring-[#0F5C4D]/25 bg-white"
                        : "border-[#E4E0D8] bg-white hover:border-[#0F5C4D]/60 hover:shadow-sm"
                    }`}
                  >
                    <div className="relative aspect-[1/1] w-full bg-[#ECE9E2] flex items-center justify-center overflow-hidden">
                      {photo ? (
                        <img
                          src={photo}
                          alt={`نمونه فرم صورت ${meta.nameFa}`}
                          className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.04]"
                        />
                      ) : (
                        <ShapeDiagram shape={id} active={active} className="w-14 h-20" />
                      )}
                    </div>
                    <div className="p-2">
                      <div className="text-xs sm:text-sm font-bold text-[#161715] group-hover:text-[#0F5C4D]">
                        {meta.nameFa}
                      </div>
                      <div className="text-[11px] text-[#75766F] truncate mt-0.5">
                        {meta.shortTag}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#ECE9E2]">
              {!skipStyleStep ? (
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#555650] hover:bg-[#F3F1EC] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>تغییر سبک ({STYLE_OPTIONS.find((s) => s.id === stylePref)?.title})</span>
                </button>
              ) : (
                <span className="text-[11px] font-semibold text-[#0F5C4D]">
                  پیشنهادها مطابق پروفایل شما فیلتر می‌شوند
                </span>
              )}
              <span className="text-[11px] text-[#75766F]">
                هر زمان می‌توانید اسکن دوربین هم انجام دهید
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
