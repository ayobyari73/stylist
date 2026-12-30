import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, Loader2, Sparkles, X } from "lucide-react";
import {
  buildStylepediaPortraitPrompt,
  PORTRAIT_BG_PRESETS,
  PORTRAIT_CLOTHING_PRESETS,
  PortraitBgPresetId,
  PortraitClothingPresetId,
  STYLEPEDIA_PORTRAIT_SYSTEM_INSTRUCTION,
} from "../data/aiPortraitPrompts";
import { formatFaNumber } from "../data/faceShapes";

export interface PortraitStyleOption {
  key: string;
  labelFa: string;
  score?: number;
}

interface AiPortraitModalProps {
  open: boolean;
  onClose: () => void;
  userImageDataUrl: string | null;
  gender: "male" | "female";
  isChild: boolean;
  hairOptions: PortraitStyleOption[];
  bangsOptions?: PortraitStyleOption[];
  glassesOptions: PortraitStyleOption[];
  beardOptions?: PortraitStyleOption[];
}

/**
 * Resizes user photo down to max 960px JPEG (q=0.84) before POSTing so hosting
 * reverse proxies (e.g. nginx 1MB default body limit) never reject with HTTP 413.
 */
async function compressPortraitDataUrl(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 960;
      const w = img.naturalWidth || img.width || 1;
      const h = img.naturalHeight || img.height || 1;
      const ratio = Math.max(w, h) > maxDim ? maxDim / Math.max(w, h) : 1;
      const targetW = Math.max(1, Math.round(w * ratio));
      const targetH = Math.max(1, Math.round(h * ratio));
      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, targetW, targetH);
      const out = canvas.toDataURL("image/jpeg", 0.84);
      resolve(out && out.startsWith("data:image/jpeg") ? out : dataUrl);
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function describeNonJsonHttpError(status: number, bodyText: string): string {
  const snippet = bodyText.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
  if (status === 413) {
    return "حجم عکس برای سرور زیاد است (HTTP 413). عکس کوچک‌تر امتحان کنید یا تنظیم محدودیت آپلود سرور را بالا ببرید.";
  }
  if (status === 404) {
    return "آدرس سرور تولید تصویر (/api/generate-portrait) پیدا نشد (HTTP 404). مطمئن شوید نسخه جدید server.ts روی هاست اجرا شده است.";
  }
  if (status === 504 || status === 524) {
    return `زمان پاسخ‌گویی سرور به پایان رسید (HTTP ${status}). احتمالاً تولید تصویر بیشتر از سقف تایم‌اوت هاست طول کشیده است.`;
  }
  if (status === 502 || status === 503) {
    return `سرویس سرور در دسترس نیست (HTTP ${status}). وضعیت کلید GEMINI_API_KEY و لاگ سرور را بررسی کنید.`;
  }
  return `خطای سرور (HTTP ${status})${snippet ? `: ${snippet}` : ""}. می‌توانید فعلاً پرامپت آماده را در Google AI Studio امتحان کنید.`;
}

export function AiPortraitModal({
  open,
  onClose,
  userImageDataUrl,
  gender,
  isChild,
  hairOptions,
  bangsOptions = [],
  glassesOptions,
  beardOptions = [],
}: AiPortraitModalProps) {
  const allowBeard = gender === "male" && !isChild;
  const allowBangs = gender === "female" && !isChild && bangsOptions.length > 0;

  const [selectedHairKey, setSelectedHairKey] = useState<string>(hairOptions[0]?.key ?? "");
  const [selectedBangsId, setSelectedBangsId] = useState<string>(bangsOptions[0]?.key ?? "");
  const [selectedGlassesKey, setSelectedGlassesKey] = useState<string>(glassesOptions[0]?.key ?? "");
  const [selectedBeardKey, setSelectedBeardKey] = useState<string>(beardOptions[0]?.key ?? "");

  const [includeHair, setIncludeHair] = useState<boolean>(hairOptions.length > 0);
  const [includeGlasses, setIncludeGlasses] = useState<boolean>(glassesOptions.length > 0);
  const [includeBeard, setIncludeBeard] = useState<boolean>(allowBeard && beardOptions.length > 0);

  const [bgPreset, setBgPreset] = useState<PortraitBgPresetId>("stone");
  const [clothingPreset, setClothingPreset] = useState<PortraitClothingPresetId>("keep");
  const [status, setStatus] = useState<"idle" | "generating" | "done" | "error">("idle");
  const [generatedDataUrl, setGeneratedDataUrl] = useState<string | null>(null);
  const [modelUsed, setModelUsed] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedSystem, setCopiedSystem] = useState(false);

  // Sync defaults cleanly when recommendation lists change
  useEffect(() => {
    if (hairOptions.length && !hairOptions.some((o) => o.key === selectedHairKey)) {
      setSelectedHairKey(hairOptions[0].key);
    }
  }, [hairOptions, selectedHairKey]);

  useEffect(() => {
    if (glassesOptions.length && !glassesOptions.some((o) => o.key === selectedGlassesKey)) {
      setSelectedGlassesKey(glassesOptions[0].key);
    }
  }, [glassesOptions, selectedGlassesKey]);

  useEffect(() => {
    if (beardOptions.length && !beardOptions.some((o) => o.key === selectedBeardKey)) {
      setSelectedBeardKey(beardOptions[0].key);
    }
  }, [beardOptions, selectedBeardKey]);

  const selectedHairOption = hairOptions.find((o) => o.key === selectedHairKey) ?? hairOptions[0];
  const selectedBangsOption = bangsOptions.find((o) => o.key === selectedBangsId) ?? null;

  const activeChangeCount =
    (includeHair && selectedHairOption ? 1 : 0) +
    (includeGlasses && selectedGlassesKey ? 1 : 0) +
    (allowBeard && includeBeard && selectedBeardKey ? 1 : 0);

  const builtPrompt = useMemo(
    () =>
      buildStylepediaPortraitPrompt({
        gender,
        isChild,
        includeHair,
        hairKey: selectedHairOption?.key ?? null,
        hairFallback: selectedHairOption?.labelFa,
        bangsId: allowBangs && selectedBangsOption ? selectedBangsOption.key : null,
        includeGlasses,
        glassesKey: selectedGlassesKey || null,
        includeBeard,
        beardKey: selectedBeardKey || null,
        clothingPreset,
        bgPreset,
      }),
    [
      allowBangs,
      bgPreset,
      clothingPreset,
      gender,
      includeBeard,
      includeGlasses,
      includeHair,
      isChild,
      selectedBangsOption,
      selectedBeardKey,
      selectedGlassesKey,
      selectedHairOption,
    ]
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
      const compactImageDataUrl = await compressPortraitDataUrl(userImageDataUrl);
      const res = await fetch("/api/generate-portrait", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageDataUrl: compactImageDataUrl,
          prompt: builtPrompt,
          gender,
          isChild,
        }),
      });
      const rawText = await res.text();
      let data: { ok?: boolean; error?: string; imageDataUrl?: string; modelUsed?: string } | null = null;
      try {
        data = JSON.parse(rawText);
      } catch {
        data = null;
      }

      if (!res.ok || !data?.imageDataUrl) {
        const message = data?.error || describeNonJsonHttpError(res.status, rawText);
        setErrorMsg(message);
        setStatus("error");
        return;
      }
      setGeneratedDataUrl(data.imageDataUrl);
      setModelUsed(data.modelUsed || null);
      setStatus("done");
    } catch (err) {
      const detail = err instanceof Error ? err.message : "";
      setErrorMsg(
        `خطای ارتباط با سرور هنگام ساخت تصویر${detail ? ` (${detail})` : ""}. لطفاً اتصال اینترنت یا سرور را بررسی کنید.`
      );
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
            <div className="flex flex-wrap items-center gap-2 mb-0.5">
              <span className="text-[11px] font-bold text-[#0F5C4D] inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>نسخه آزمایشی تولید تصویر</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F3F1EC] text-[#555650]">
                {activeChangeCount === 0
                  ? "فقط نور و پس‌زمینه"
                  : `${formatFaNumber(activeChangeCount)} تغییر فعال`}
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-[#161715]">
              پرتره استودیویی با استایل پیشنهادی
            </h2>
            <p className="text-xs text-[#6B6D67] mt-0.5">
              می‌توانید فقط یک گزینه (مثلاً فقط مدل مو یا فقط عینک) را تست کنید و بقیه را روی «بدون تغییر» بگذارید.
            </p>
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

        {/* Selectable & Toggleable Recommendations */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          {/* Hair Selector */}
          <div className={`p-3 rounded-2xl border space-y-2 transition-colors ${
            includeHair ? "bg-[#FAF9F6] border-[#0F5C4D]/35" : "bg-[#F5F4F0] border-[#E4E0D8] opacity-80"
          }`}>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="ai-hair-select" className="font-bold text-[#161715]">مدل مو</label>
              <button
                type="button"
                onClick={() => setIncludeHair((v) => !v)}
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full cursor-pointer transition-colors ${
                  includeHair ? "bg-[#EDF4F2] text-[#0F5C4D]" : "bg-[#EAE6DE] text-[#555650]"
                }`}
              >
                {includeHair ? "فعال" : "بدون تغییر"}
              </button>
            </div>
            <select
              id="ai-hair-select"
              value={includeHair ? selectedHairKey : "__keep__"}
              onChange={(e) => {
                if (e.target.value === "__keep__") {
                  setIncludeHair(false);
                } else {
                  setIncludeHair(true);
                  setSelectedHairKey(e.target.value);
                }
              }}
              className="w-full min-h-[36px] px-2.5 rounded-xl bg-white border border-[#DFDBD2] text-xs font-semibold text-[#161715] outline-none focus:border-[#0F5C4D]"
            >
              <option value="__keep__">بدون تغییر (حفظ موی اصلی)</option>
              {hairOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.labelFa}
                  {typeof opt.score === "number" ? ` (${formatFaNumber(opt.score)}٪)` : ""}
                </option>
              ))}
            </select>
            {allowBangs && includeHair && (
              <select
                aria-label="انتخاب چتری"
                value={selectedBangsId}
                onChange={(e) => setSelectedBangsId(e.target.value)}
                className="w-full min-h-[34px] px-2.5 rounded-xl bg-white border border-[#DFDBD2] text-[11px] font-medium text-[#3F413C] outline-none focus:border-[#0F5C4D]"
              >
                <option value="">بدون چتری</option>
                {bangsOptions.map((b) => (
                  <option key={b.key} value={b.key}>
                    چتری: {b.labelFa}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Glasses Selector */}
          <div className={`p-3 rounded-2xl border space-y-2 transition-colors ${
            includeGlasses ? "bg-[#FAF9F6] border-[#0F5C4D]/35" : "bg-[#F5F4F0] border-[#E4E0D8] opacity-80"
          }`}>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="ai-glasses-select" className="font-bold text-[#161715]">عینک</label>
              <button
                type="button"
                onClick={() => setIncludeGlasses((v) => !v)}
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full cursor-pointer transition-colors ${
                  includeGlasses ? "bg-[#EDF4F2] text-[#0F5C4D]" : "bg-[#EAE6DE] text-[#555650]"
                }`}
              >
                {includeGlasses ? "فعال" : "حذف شده"}
              </button>
            </div>
            <select
              id="ai-glasses-select"
              value={includeGlasses ? selectedGlassesKey : "__none__"}
              onChange={(e) => {
                if (e.target.value === "__none__") {
                  setIncludeGlasses(false);
                } else {
                  setIncludeGlasses(true);
                  setSelectedGlassesKey(e.target.value);
                }
              }}
              className="w-full min-h-[36px] px-2.5 rounded-xl bg-white border border-[#DFDBD2] text-xs font-semibold text-[#161715] outline-none focus:border-[#0F5C4D]"
            >
              <option value="__none__">بدون عینک</option>
              {glassesOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.labelFa}
                  {typeof opt.score === "number" ? ` (${formatFaNumber(opt.score)}٪)` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Beard Selector (Adult Men Only) */}
          {allowBeard && (
            <div className={`p-3 rounded-2xl border space-y-2 transition-colors ${
              includeBeard ? "bg-[#FAF9F6] border-[#0F5C4D]/35" : "bg-[#F5F4F0] border-[#E4E0D8] opacity-80"
            }`}>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="ai-beard-select" className="font-bold text-[#161715]">مدل ریش</label>
                <button
                  type="button"
                  onClick={() => setIncludeBeard((v) => !v)}
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full cursor-pointer transition-colors ${
                    includeBeard ? "bg-[#EDF4F2] text-[#0F5C4D]" : "bg-[#EAE6DE] text-[#555650]"
                  }`}
                >
                  {includeBeard ? "فعال" : "بدون تغییر"}
                </button>
              </div>
              <select
                id="ai-beard-select"
                value={includeBeard ? selectedBeardKey : "__keep__"}
                onChange={(e) => {
                  if (e.target.value === "__keep__") {
                    setIncludeBeard(false);
                  } else {
                    setIncludeBeard(true);
                    setSelectedBeardKey(e.target.value);
                  }
                }}
                className="w-full min-h-[36px] px-2.5 rounded-xl bg-white border border-[#DFDBD2] text-xs font-semibold text-[#161715] outline-none focus:border-[#0F5C4D]"
              >
                <option value="__keep__">بدون تغییر (حفظ ریش فعلی)</option>
                {beardOptions.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.labelFa}
                    {typeof opt.score === "number" ? ` (${formatFaNumber(opt.score)}٪)` : ""}
                  </option>
                ))}
              </select>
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
