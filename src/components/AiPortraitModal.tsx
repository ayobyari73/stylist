import { useMemo, useState } from "react";
import { Check, Copy, Download, Loader2, Sparkles, X } from "lucide-react";
import {
  buildStylepediaPortraitPrompt,
  PORTRAIT_BG_PRESETS,
  PORTRAIT_CLOTHING_PRESETS,
  PortraitBgPresetId,
  PortraitClothingPresetId,
  STYLEPEDIA_PORTRAIT_SYSTEM_INSTRUCTION,
} from "../data/aiPortraitPrompts";

interface AiPortraitModalProps {
  open: boolean;
  onClose: () => void;
  userImageDataUrl: string | null;
  gender: "male" | "female";
  isChild: boolean;
  hairKey?: string | null;
  hairLabelFa?: string | null;
  bangsId?: string | null;
  bangsLabelFa?: string | null;
  glassesKey?: string | null;
  glassesLabelFa?: string | null;
  beardKey?: string | null;
  beardLabelFa?: string | null;
}

export function AiPortraitModal({
  open,
  onClose,
  userImageDataUrl,
  gender,
  isChild,
  hairKey,
  hairLabelFa,
  bangsId,
  bangsLabelFa,
  glassesKey,
  glassesLabelFa,
  beardKey,
  beardLabelFa,
}: AiPortraitModalProps) {
  const allowBeard = gender === "male" && !isChild;
  const [includeGlasses, setIncludeGlasses] = useState<boolean>(Boolean(glassesKey));
  const [bgPreset, setBgPreset] = useState<PortraitBgPresetId>("stone");
  const [clothingPreset, setClothingPreset] = useState<PortraitClothingPresetId>("dark_shirt");
  const [status, setStatus] = useState<"idle" | "generating" | "done" | "error">("idle");
  const [generatedDataUrl, setGeneratedDataUrl] = useState<string | null>(null);
  const [modelUsed, setModelUsed] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedSystem, setCopiedSystem] = useState(false);

  const builtPrompt = useMemo(
    () =>
      buildStylepediaPortraitPrompt({
        gender,
        isChild,
        hairKey,
        hairFallback: hairLabelFa || undefined,
        bangsId,
        glassesKey,
        includeGlasses,
        beardKey,
        clothingPreset,
        bgPreset,
      }),
    [allowBeard, bangsId, beardKey, bgPreset, clothingPreset, gender, glassesKey, hairKey, hairLabelFa, includeGlasses, isChild]
  );

  if (!open) return null;

  const handleCopy = async (text: string, type: "prompt" | "system") => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "prompt") {
        setCopiedPrompt(true);
        window.setTimeout(() => setCopiedPrompt(false), 1800);
      } else {
        setCopiedSystem(true);
        window.setTimeout(() => setCopiedSystem(false), 1800);
      }
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleGenerate = async () => {
    if (!userImageDataUrl) {
      setErrorMsg("برای ساخت تصویر، ابتدا یک عکس چهره اسکن یا آپلود کنید. فعلاً می‌توانید پرامپت آماده را کپی کنید.");
      setStatus("error");
      return;
    }
    setStatus("generating");
    setErrorMsg(null);
    setGeneratedDataUrl(null);
    try {
      const res = await fetch("/api/generate-portrait", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageDataUrl: userImageDataUrl,
          prompt: builtPrompt,
          gender,
          isChild,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.imageDataUrl) {
        setErrorMsg(data?.error || "ساخت تصویر با هوش مصنوعی انجام نشد. می‌توانید پرامپت آماده را در Google AI Studio امتحان کنید.");
        setStatus("error");
        return;
      }
      setGeneratedDataUrl(data.imageDataUrl);
      setModelUsed(data.modelUsed || null);
      setStatus("done");
    } catch {
      setErrorMsg("خطای ارتباط با سرور هنگام ساخت تصویر.");
      setStatus("error");
    }
  };

  const handleDownload = () => {
    if (!generatedDataUrl) return;
    const a = document.createElement("a");
    a.href = generatedDataUrl;
    a.download = `rokhsanj-ai-portrait-${Date.now()}.png`;
    a.click();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ساخت پرتره استودیویی با هوش مصنوعی"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white border border-[#E4E0D8] p-5 sm:p-6 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold text-[#0F5C4D] inline-flex items-center gap-1 mb-0.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>نسخه آزمایشی تولید تصویر</span>
            </div>
            <h2 className="text-lg font-extrabold text-[#161715]">
              پرتره استودیویی با استایل پیشنهادی
            </h2>
          </div>
          <button
            type="button"
            aria-label="بستن"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E3DA] flex items-center justify-center text-[#2D2F2B] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary of exact recommendations applied */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <div className="p-3 rounded-2xl bg-[#FAF9F6] border border-[#ECE9E2]">
            <div className="text-[#75766F] font-semibold mb-0.5">مدل مو</div>
            <div className="font-bold text-[#161715]">
              {hairLabelFa || "متعادل"}
              {bangsLabelFa ? ` + ${bangsLabelFa}` : ""}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-[#FAF9F6] border border-[#ECE9E2]">
            <div className="text-[#75766F] font-semibold mb-0.5 flex items-center justify-between">
              <span>عینک</span>
              {glassesKey && (
                <button
                  type="button"
                  onClick={() => setIncludeGlasses((v) => !v)}
                  className="text-[10px] font-bold text-[#0F5C4D] hover:underline cursor-pointer"
                >
                  {includeGlasses ? "حذف" : "اضافه"}
                </button>
              )}
            </div>
            <div className="font-bold text-[#161715]">
              {includeGlasses && glassesLabelFa ? glassesLabelFa : "بدون عینک"}
            </div>
          </div>
          {allowBeard && (
            <div className="p-3 rounded-2xl bg-[#FAF9F6] border border-[#ECE9E2]">
              <div className="text-[#75766F] font-semibold mb-0.5">مدل ریش</div>
              <div className="font-bold text-[#161715]">{beardLabelFa || "طبیعی فعلی"}</div>
            </div>
          )}
        </div>

        {/* Controls: Background & Clothing */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="text-xs font-bold text-[#161715]">رنگ پس‌زمینه استودیو</div>
            <div className="flex flex-wrap gap-1.5">
              {PORTRAIT_BG_PRESETS.map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setBgPreset(bg.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer border transition-colors ${
                    bgPreset === bg.id
                      ? "bg-[#161715] text-white border-[#161715]"
                      : "bg-white text-[#2D2F2B] border-[#E4E0D8] hover:border-[#0F5C4D]"
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                    style={{ backgroundColor: bg.swatchHex }}
                  />
                  <span>{bg.labelFa}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-[#161715]">لباس پیشنهادی</div>
            <div className="flex flex-wrap gap-1.5">
              {PORTRAIT_CLOTHING_PRESETS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setClothingPreset(c.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer border transition-colors ${
                    clothingPreset === c.id
                      ? "bg-[#0F5C4D] text-white border-[#0F5C4D]"
                      : "bg-white text-[#2D2F2B] border-[#E4E0D8] hover:border-[#0F5C4D]"
                  }`}
                >
                  {c.labelFa}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Result Preview */}
        {generatedDataUrl ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {userImageDataUrl && (
                <figure className="rounded-2xl overflow-hidden bg-[#F2EFE9] border border-[#E4E0D8]">
                  <img
                    src={userImageDataUrl}
                    alt="عکس اصلی"
                    className="w-full aspect-[3/4] object-cover object-top"
                  />
                  <figcaption className="text-[11px] text-center py-1.5 font-semibold text-[#555650]">
                    قبل (عکس اصلی)
                  </figcaption>
                </figure>
              )}
              <figure className="rounded-2xl overflow-hidden bg-[#F2EFE9] border border-[#0F5C4D]/50">
                <img
                  src={generatedDataUrl}
                  alt="پرتره تولیدشده با هوش مصنوعی"
                  className="w-full aspect-[3/4] object-cover object-top"
                />
                <figcaption className="text-[11px] text-center py-1.5 font-bold text-[#0F5C4D]">
                  بعد (پیشنهاد رخ‌سنج)
                  {modelUsed ? ` · ${modelUsed}` : ""}
                </figcaption>
              </figure>
            </div>
            <button
              type="button"
              onClick={handleDownload}
              className="w-full min-h-[42px] px-4 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>دانلود پرتره خروجی (PNG)</span>
            </button>
          </div>
        ) : null}

        {status === "error" && errorMsg && (
          <div className="p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] leading-relaxed">
            {errorMsg}
          </div>
        )}

        {/* Primary Generate CTA */}
        <button
          type="button"
          onClick={handleGenerate}
          disabled={status === "generating"}
          className="w-full min-h-[46px] px-4 rounded-2xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
        >
          {status === "generating" ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>در حال تولید پرتره (حدود ۱۰ تا ۲۰ ثانیه)...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>{generatedDataUrl ? "ساخت مجدد تصویر" : "تولید تصویر پرتره با هوش مصنوعی"}</span>
            </>
          )}
        </button>

        {/* AI Studio manual copy controls */}
        <div className="pt-3 border-t border-[#ECE9E2] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#555650]">تست مستقیم در Google AI Studio:</span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(STYLEPEDIA_PORTRAIT_SYSTEM_INSTRUCTION, "system")}
                className="px-3 py-1.5 rounded-lg bg-[#F3F1EC] hover:bg-[#E7E3DA] text-[11px] font-bold text-[#161715] inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedSystem ? <Check className="w-3 h-3 text-[#0F5C4D]" /> : <Copy className="w-3 h-3" />}
                <span>{copiedSystem ? "کپی شد" : "کپی System Instruction"}</span>
              </button>
              <button
                type="button"
                onClick={() => handleCopy(builtPrompt, "prompt")}
                className="px-3 py-1.5 rounded-lg bg-[#EDF4F2] hover:bg-[#DCEBE6] text-[11px] font-bold text-[#0F5C4D] inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedPrompt ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedPrompt ? "کپی شد" : "کپی User Prompt"}</span>
              </button>
            </div>
          </div>
          <pre
            dir="ltr"
            className="text-[11px] leading-relaxed font-mono bg-[#FAF9F6] border border-[#ECE9E2] rounded-xl p-3 max-h-40 overflow-y-auto whitespace-pre-wrap text-[#3F413C]"
          >
            {builtPrompt}
          </pre>
        </div>
      </div>
    </div>
  );
}
