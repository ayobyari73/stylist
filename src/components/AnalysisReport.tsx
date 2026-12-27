import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Glasses,
  Loader2,
  RefreshCw,
  Scissors,
  Shirt,
  Sparkles,
  X,
} from "lucide-react";
import { getBeardsForFaceShape } from "../data/beardStyles";
import { getFramesForFaceShape } from "../data/glassesStyles";
import { getHairstylesForFaceShape } from "../data/hairStyles";
import { FACE_SHAPES, formatFaNumber } from "../data/faceShapes";
import { getGeometricStylingFallback } from "../data/geometricStyling";
import { downloadPersonalStyleCard } from "../lib/styleCardGenerator";
import {
  AiFaceAnalysis,
  FaceShapeId,
  GeometricAssessment,
  GlassesFrameKey,
  LandmarkKeypoints,
  StylePreference,
} from "../types/face";
import { BeardDiagram } from "./BeardDiagram";
import { GlassesDiagram } from "./GlassesDiagram";
import { GlassesTryOnModal } from "./GlassesTryOnModal";
import { HairDiagram } from "./HairDiagram";
import { ShapeDiagram } from "./ShapeDiagram";

interface AnalysisReportProps {
  imageDataUrl: string | null;
  geometric: GeometricAssessment | null;
  aiAnalysis: AiFaceAnalysis | null;
  manualShape?: FaceShapeId | null;
  isDetectingGeometry?: boolean;
  isAnalyzingAi: boolean;
  aiError: string | null;
  aiFallbackNotice?: boolean;
  aiRetryAttempt?: number;
  retryCooldownSec?: number;
  manualRetryCount?: number;
  maxManualRetries?: number;
  stylePreference: StylePreference;
  onChangeStyleAndReanalyze: (pref: StylePreference) => void;
  onRetryAi: () => void;
  onStartNewScan: () => void;
  onOpenQuickPicker?: () => void;
  onOpenBeardAdvisor: () => void;
  onOpenGlassesAdvisor: () => void;
  onOpenHairAdvisor?: () => void;
}

type RecommendationTab = "beard" | "glasses" | "style";

function AnnotatedPortrait({
  imageDataUrl,
  keypoints,
  showOverlay,
}: {
  imageDataUrl: string;
  keypoints: LandmarkKeypoints | null;
  showOverlay: boolean;
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgSize, setImgSize] = useState<{ src: string; w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0 && el.naturalHeight > 0) {
      setImgSize((prev) =>
        prev &&
        prev.src === imageDataUrl &&
        prev.w === el.naturalWidth &&
        prev.h === el.naturalHeight
          ? prev
          : { src: imageDataUrl, w: el.naturalWidth, h: el.naturalHeight }
      );
    }
  }, [imageDataUrl]);

  const hasExactSize = Boolean(
    imgSize && imgSize.src === imageDataUrl && imgSize.w > 0 && imgSize.h > 0
  );
  const vw = hasExactSize ? imgSize!.w : 0;
  const vh = hasExactSize ? imgSize!.h : 0;
  const unit = Math.min(vw, vh);

  return (
    <div className="w-full rounded-2xl overflow-hidden bg-[#ECE9E2] border border-[#E4E0D8] grid max-h-[460px] shadow-xs">
      <img
        ref={imgRef}
        src={imageDataUrl}
        alt="تصویر ثبت‌شده برای تحلیل فرم صورت"
        referrerPolicy="no-referrer"
        onLoad={(e) => {
          const el = e.currentTarget;
          if (el.naturalWidth > 0 && el.naturalHeight > 0) {
            setImgSize({ src: imageDataUrl, w: el.naturalWidth, h: el.naturalHeight });
          }
        }}
        className="col-start-1 row-start-1 block w-full h-full max-h-[460px] object-contain"
      />
      {showOverlay && keypoints && hasExactSize && (
        <svg
          viewBox={`0 0 ${vw} ${vh}`}
          preserveAspectRatio="xMidYMid meet"
          className="col-start-1 row-start-1 w-full h-full max-h-[460px] pointer-events-none"
          aria-hidden="true"
        >
            {/* Face contour */}
            <polygon
              points={keypoints.contour.map((p) => `${p.x * vw},${p.y * vh}`).join(" ")}
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth={unit * 0.0045}
            />

            {/* Vertical length axis */}
            <line
              x1={keypoints.hairlineEst.x * vw}
              y1={keypoints.hairlineEst.y * vh}
              x2={keypoints.chinBottom.x * vw}
              y2={keypoints.chinBottom.y * vh}
              stroke="rgba(255,255,255,0.78)"
              strokeWidth={unit * 0.0045}
              strokeDasharray={`${unit * 0.016} ${unit * 0.016}`}
            />

            {/* Forehead width */}
            <line
              x1={keypoints.foreheadLeft.x * vw}
              y1={keypoints.foreheadLeft.y * vh}
              x2={keypoints.foreheadRight.x * vw}
              y2={keypoints.foreheadRight.y * vh}
              stroke="#FFFFFF"
              strokeWidth={unit * 0.0065}
            />
            <circle
              cx={keypoints.foreheadLeft.x * vw}
              cy={keypoints.foreheadLeft.y * vh}
              r={unit * 0.011}
              fill="#FFFFFF"
            />
            <circle
              cx={keypoints.foreheadRight.x * vw}
              cy={keypoints.foreheadRight.y * vh}
              r={unit * 0.011}
              fill="#FFFFFF"
            />

            {/* Cheekbone width */}
            <line
              x1={keypoints.cheekLeft.x * vw}
              y1={keypoints.cheekLeft.y * vh}
              x2={keypoints.cheekRight.x * vw}
              y2={keypoints.cheekRight.y * vh}
              stroke="#34D399"
              strokeWidth={unit * 0.0085}
            />
            <circle
              cx={keypoints.cheekLeft.x * vw}
              cy={keypoints.cheekLeft.y * vh}
              r={unit * 0.0125}
              fill="#34D399"
            />
            <circle
              cx={keypoints.cheekRight.x * vw}
              cy={keypoints.cheekRight.y * vh}
              r={unit * 0.0125}
              fill="#34D399"
            />

            {/* Jawline width */}
            <line
              x1={keypoints.jawLeft.x * vw}
              y1={keypoints.jawLeft.y * vh}
              x2={keypoints.jawRight.x * vw}
              y2={keypoints.jawRight.y * vh}
              stroke="#FBBF24"
              strokeWidth={unit * 0.007}
            />
            <circle
              cx={keypoints.jawLeft.x * vw}
              cy={keypoints.jawLeft.y * vh}
              r={unit * 0.0115}
              fill="#FBBF24"
            />
            <circle
              cx={keypoints.jawRight.x * vw}
              cy={keypoints.jawRight.y * vh}
              r={unit * 0.0115}
              fill="#FBBF24"
            />

            {/* Top & bottom nodes */}
            <circle
              cx={keypoints.hairlineEst.x * vw}
              cy={keypoints.hairlineEst.y * vh}
              r={unit * 0.0105}
              fill="#FFFFFF"
            />
            <circle
              cx={keypoints.chinBottom.x * vw}
              cy={keypoints.chinBottom.y * vh}
              r={unit * 0.0105}
              fill="#FFFFFF"
            />
        </svg>
      )}
    </div>
  );
}

export function AnalysisReport({
  imageDataUrl,
  geometric,
  aiAnalysis,
  manualShape = null,
  isDetectingGeometry = false,
  isAnalyzingAi,
  aiError,
  aiFallbackNotice = false,
  aiRetryAttempt = 0,
  retryCooldownSec = 0,
  manualRetryCount = 0,
  maxManualRetries = 3,
  stylePreference,
  onChangeStyleAndReanalyze,
  onRetryAi,
  onStartNewScan,
  onOpenQuickPicker,
  onOpenBeardAdvisor,
  onOpenGlassesAdvisor,
  onOpenHairAdvisor,
}: AnalysisReportProps) {
  const [showCalipers, setShowCalipers] = useState(true);
  const [copiedBarber, setCopiedBarber] = useState(false);
  const [copiedOptician, setCopiedOptician] = useState(false);
  const [copiedAllSummary, setCopiedAllSummary] = useState(false);
  const [downloadingCard, setDownloadingCard] = useState(false);
  const [tryOnFrameKey, setTryOnFrameKey] = useState<GlassesFrameKey | null>(null);
  const [recTab, setRecTab] = useState<RecommendationTab>(
    stylePreference === "female" ? "glasses" : "beard"
  );

  useEffect(() => {
    if (stylePreference === "female" && recTab === "beard") {
      setRecTab("glasses");
    }
  }, [stylePreference, recTab]);

  if (!imageDataUrl && !geometric && !aiAnalysis && !manualShape) {
    return (
      <div className="atelier-card rounded-3xl overflow-hidden max-w-3xl mx-auto animate-atelier-in">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-5 relative min-h-[220px] bg-[#ECE9E2]">
            <img
              src="/images/atelier-still-life.jpg"
              alt="فریم عینک، کولیس برنجی و شانه اصلاح روی سنگ آهک گرم"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            <div className="text-xs font-semibold text-[#0F5C4D] mb-2">
              گزارش اختصاصی آنالیز چهره
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#161715] mb-2.5 tracking-tight">
              هنوز اسکن فعالی ثبت نشده است
            </h2>
            <p className="text-sm text-[#555650] leading-relaxed mb-5">
              با دوربین یا عکس گالری شروع کنید تا فرم صورت و پیشنهادهای شخصی‌سازی‌شده در چند ثانیه آماده شود؛ یا اگر فعلاً عکس ندارید، فرم خود را در ۱۰ ثانیه انتخاب کنید.
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs text-[#3F413C] mb-6">
              <div className="p-2.5 rounded-xl bg-[#F6F5F1] font-medium">محاسبه ۴۷۸ نقطه چهره</div>
              <div className="p-2.5 rounded-xl bg-[#F6F5F1] font-medium">تست مجازی ۱۸ فریم عینک</div>
              <div className="p-2.5 rounded-xl bg-[#F6F5F1] font-medium">پیشنهاد مدل ریش اختصاصی</div>
              <div className="p-2.5 rounded-xl bg-[#F6F5F1] font-medium">کارت قابل دانلود و اشتراک</div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onStartNewScan}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0F5C4D] hover:bg-[#126D5B] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
              >
                <Camera className="w-4 h-4" />
                <span>شروع اسکن با دوربین</span>
              </button>
              {onOpenQuickPicker && (
                <button
                  type="button"
                  onClick={onOpenQuickPicker}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E3DA] text-[#161715] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4 text-[#0F5C4D]" />
                  <span>انتخاب سریع در ۱۰ ثانیه</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const finalShapeId: FaceShapeId =
    aiAnalysis?.primaryShape ?? geometric?.primaryShape ?? manualShape ?? "oval";
  const secondaryShapeId: FaceShapeId | null =
    aiAnalysis && aiAnalysis.secondaryShape !== "none"
      ? aiAnalysis.secondaryShape
      : geometric?.secondaryShape ?? null;
  const finalConfidence = aiAnalysis?.confidence ?? geometric?.confidence ?? 0;
  const shapeMeta = FACE_SHAPES[finalShapeId];
  const secondaryMeta = secondaryShapeId ? FACE_SHAPES[secondaryShapeId] : null;
  const isManualOnly = !imageDataUrl && !geometric && !aiAnalysis && Boolean(manualShape);

  const rankedScores = aiAnalysis?.shapeScores?.length
    ? [...aiAnalysis.shapeScores].sort((a, b) => b.score - a.score)
    : geometric?.scores ?? [];

  const metrics = geometric?.metrics ?? null;
  const fallbackBeards = getBeardsForFaceShape(finalShapeId);
  const fallbackFrames = getFramesForFaceShape(finalShapeId);
  const fallbackHairstyles = getHairstylesForFaceShape(finalShapeId, stylePreference);
  const fallbackStyling = getGeometricStylingFallback(finalShapeId, stylePreference);
  const aiBeardGuide = aiAnalysis?.beardGuide ?? null;
  const aiGlassesGuide = aiAnalysis?.glassesGuide ?? null;
  const resolvedStyling = aiAnalysis?.styling ?? fallbackStyling;
  const hasHitManualRetryLimit = manualRetryCount >= maxManualRetries;
  const isRetryDisabled = isAnalyzingAi || retryCooldownSec > 0;

  const handleCopyBarberNote = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBarber(true);
      setTimeout(() => setCopiedBarber(false), 2000);
    } catch {
      // Ignore clipboard restrictions gracefully
    }
  };

  const handleCopyOpticianNote = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedOptician(true);
      setTimeout(() => setCopiedOptician(false), 2000);
    } catch {
      // Ignore clipboard restrictions gracefully
    }
  };

  const topFrameKey: GlassesFrameKey =
    aiGlassesGuide?.recommendedFrames?.[0]?.frameKey ??
    fallbackFrames.recommended[0]?.key ??
    "rectangular";
  const topFrameName =
    aiGlassesGuide?.recommendedFrames?.[0]?.name ??
    fallbackFrames.recommended[0]?.nameFa ??
    "فریم مستطیلی";
  const topFrameShort = topFrameName.replace(/\s*\([^)]*\)\s*/g, "").trim();
  const topFrameTip =
    aiGlassesGuide?.recommendedFrames?.[0]?.sizeAndBridgeTip ??
    fallbackFrames.recommended[0]?.lensSizeGuide ??
    undefined;
  const topBeardItem = fallbackBeards.recommended[0] ?? null;
  const topBeardName =
    aiBeardGuide?.recommendedBeards?.[0]?.name ?? topBeardItem?.nameFa ?? undefined;
  const topBeardShort = topBeardName?.replace(/\s*\([^)]*\)\s*/g, "").trim();
  const topHairItem = fallbackHairstyles.recommended[0] ?? null;
  const topHairName = topHairItem?.nameFa ?? "مدل موی متعادل";
  const topHairShort = topHairName.replace(/\s*\([^)]*\)\s*/g, "").trim();
  const canTryOn = Boolean(imageDataUrl && geometric?.keypoints);
  const manualRefPhotos: Partial<Record<FaceShapeId, string>> = {
    oval: "/images/shape-oval.jpg",
    round: "/images/shape-round.jpg",
    square: "/images/shape-square.jpg",
    oblong: "/images/shape-oblong.jpg",
    heart: "/images/shape-heart.jpg",
    diamond: "/images/shape-diamond.jpg",
  };
  const manualRefPhoto = manualRefPhotos[finalShapeId] ?? null;

  const handleCopyAllSummary = async () => {
    const lines = [
      `خلاصه استایل شخصی رخ‌سنج — فرم صورت ${shapeMeta.nameFa}`,
      `بهترین فریم عینک: ${topFrameName}${topFrameTip ? ` (${topFrameTip})` : ""}`,
      ...(stylePreference !== "female" && topBeardName
        ? [`بهترین مدل ریش: ${topBeardName}`]
        : []),
      `بهترین مدل مو: ${topHairName}`,
      ...(aiBeardGuide?.barberSummary ? [`راهنمای آرایشگر: ${aiBeardGuide.barberSummary}`] : []),
      ...(aiGlassesGuide?.opticianSummary
        ? [`راهنمای عینک‌ساز: ${aiGlassesGuide.opticianSummary}`]
        : []),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedAllSummary(true);
      setTimeout(() => setCopiedAllSummary(false), 2200);
    } catch {
      // Ignore clipboard failures gracefully
    }
  };

  const handleDownloadCard = async () => {
    if (downloadingCard) return;
    setDownloadingCard(true);
    try {
      await downloadPersonalStyleCard({
        shapeId: finalShapeId,
        confidence: finalConfidence,
        stylePreference,
        topGlassesName: topFrameName,
        topGlassesTip: topFrameTip,
        topBeardName: stylePreference !== "female" ? topBeardName : undefined,
        topHairName,
        lengthToWidthRatio: metrics?.lengthToWidthRatio,
        jawAngleDeg: metrics?.jawAngleDeg,
        summaryText: aiAnalysis?.summary || shapeMeta.summary,
        userImageDataUrl: imageDataUrl,
      });
    } finally {
      setDownloadingCard(false);
    }
  };

  const recTabs: { id: RecommendationTab; label: string; icon: typeof Scissors }[] =
    stylePreference === "female"
      ? [
          { id: "glasses", label: "راهنمای عینک", icon: Glasses },
          { id: "style", label: "مو و استایل", icon: Sparkles },
        ]
      : [
          { id: "beard", label: "مدل ریش", icon: Scissors },
          { id: "glasses", label: "راهنمای عینک", icon: Glasses },
          { id: "style", label: "مو و استایل", icon: Sparkles },
        ];

  return (
    <div className="space-y-7 sm:space-y-8 animate-atelier-in">
      {/* Top Diagnosis Hero */}
      <section className="atelier-card rounded-3xl p-5 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Captured Portrait + Calipers */}
          <div className="lg:col-span-4 flex flex-col gap-3">
            {imageDataUrl ? (
              <AnnotatedPortrait
                imageDataUrl={imageDataUrl}
                keypoints={geometric?.keypoints ?? null}
                showOverlay={showCalipers}
              />
            ) : manualRefPhoto ? (
              <div className="w-full aspect-[3/4] rounded-2xl overflow-hidden bg-[#ECE9E2] border border-[#E4E0D8] relative shadow-xs">
                <img
                  src={manualRefPhoto}
                  alt={`پرتره مرجع فرم صورت ${shapeMeta.nameFa}`}
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute bottom-3 left-3 p-1.5 rounded-xl bg-white/92 backdrop-blur-sm border border-[#E4E0D8]">
                  <ShapeDiagram shape={finalShapeId} active className="w-9 h-12" />
                </div>
              </div>
            ) : (
              <div className="w-full aspect-[3/4] rounded-2xl bg-[#ECE9E2] border border-[#E4E0D8] flex items-center justify-center">
                <ShapeDiagram shape={finalShapeId} active className="w-36 h-48" />
              </div>
            )}

            <div className="flex items-center justify-between gap-2 text-xs text-[#555650]">
              {geometric ? (
                <button
                  type="button"
                  onClick={() => setShowCalipers((v) => !v)}
                  className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-2.5 rounded-xl hover:bg-[#F3F1EC] text-[#2D2F2B] font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  {showCalipers ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  <span>{showCalipers ? "مخفی‌سازی خطوط" : "نمایش خطوط"}</span>
                </button>
              ) : (
                <span>{isManualOnly ? "نمونه مرجع فرم صورت" : "تحلیل بصری هوشمند"}</span>
              )}

              <button
                type="button"
                onClick={onStartNewScan}
                className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-2.5 rounded-xl hover:bg-[#F2F2EE] text-[#0F5C4D] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-4 h-4" />
                <span>اسکن مجدد</span>
              </button>
            </div>
          </div>

          {/* Primary Classification & Reasoning */}
          <div className="lg:col-span-8 flex flex-col justify-between gap-6">
            <div>
              {/* Quiet unboxed metadata line */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#575854] mb-3">
                <span>
                  {isManualOnly
                    ? "انتخاب سریع فرم صورت · بر اساس الگوی استاندارد"
                    : aiAnalysis
                      ? "تأیید ترکیبی سنسور سه‌بعدی و بینایی هوشمند"
                      : isDetectingGeometry
                        ? "تحلیل اولیه آماده — در حال محاسبه هندسه ۴۷۸ نقطه"
                        : isAnalyzingAi
                          ? "اندازه‌گیری سه‌بعدی اولیه — در حال تکمیل با تحلیل هوشمند"
                          : "اندازه‌گیری هندسی ۴۷۸ نقطه چهره"}
                </span>
                {!isManualOnly && finalConfidence > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums font-semibold text-[#0F5C4D]">
                      اطمینان {formatFaNumber(finalConfidence)}٪
                    </span>
                  </>
                )}
                {metrics && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      میانگین {formatFaNumber(metrics.samplesAveraged)} فریم
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-start justify-between gap-4">
                <div>
                  <h1 className="text-3xl sm:text-4xl font-extrabold text-[#141513] tracking-tight mb-2">
                    فرم صورت {shapeMeta.nameFa}
                  </h1>
                  <div className="text-sm text-[#575854] flex flex-wrap items-center gap-2">
                    <span>{shapeMeta.shortTag}</span>
                    {secondaryMeta && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>گرایش ثانویه به فرم {secondaryMeta.nameFa}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="hidden sm:block shrink-0 p-2 rounded-2xl bg-[#F7F7F5] border border-[#EFEFEA]">
                  <ShapeDiagram shape={finalShapeId} active className="w-16 h-24" />
                </div>
              </div>

              {/* Progressive On-Device Geometric + AI Loading Banner */}
              {(isDetectingGeometry || isAnalyzingAi) && (
                <div className="mt-5 p-4 rounded-2xl bg-[#EDF4F2] border border-[#CBE0D9] flex items-center gap-3 text-sm text-[#0F5C4D]">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>
                    {isDetectingGeometry
                      ? "در حال محاسبه سریع ۴۷۸ نقطه چهره روی دستگاه شما..."
                      : aiRetryAttempt > 0
                        ? "سرویس هوشمند موقتاً شلوغ است — در حال تلاش مجدد خودکار..."
                        : "پیشنهادهای اولیه آماده است؛ در حال تکمیل دستورالعمل اختصاصی هوش مصنوعی..."}
                  </span>
                </div>
              )}

              {/* One-Tap Personal Action Bar (Download PNG, Copy All, Direct Try-On) */}
              <div className="mt-5 flex flex-wrap items-center gap-2">
                {canTryOn && (
                  <button
                    type="button"
                    onClick={() => setTryOnFrameKey(topFrameKey)}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0F5C4D] hover:bg-[#126D5B] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-4 h-4" />
                    <span>تست فوری عینک روی عکس من</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleDownloadCard}
                  disabled={downloadingCard}
                  className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                    canTryOn
                      ? "bg-[#F3F1EC] hover:bg-[#E7E3DA] text-[#161715]"
                      : "bg-[#0F5C4D] hover:bg-[#126D5B] text-white shadow-xs"
                  }`}
                >
                  {downloadingCard ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>دانلود کارت استایل (PNG)</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyAllSummary}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E4E0D8] bg-white hover:bg-[#F6F5F1] text-[#161715] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedAllSummary ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#0F5C4D]" />
                      <span>خلاصه کپی شد</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>کپی خلاصه کامل</span>
                    </>
                  )}
                </button>

                {isManualOnly && (
                  <button
                    type="button"
                    onClick={onStartNewScan}
                    className="min-h-[42px] px-3 text-xs font-semibold text-[#0F5C4D] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>تأیید دقیق‌تر با دوربین</span>
                  </button>
                )}
              </div>

              {/* Above-the-Fold Top 3 Personal Picks Strip */}
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (canTryOn) setTryOnFrameKey(topFrameKey);
                    else onOpenGlassesAdvisor();
                  }}
                  className="text-right p-3.5 rounded-2xl bg-[#F6F5F1] hover:bg-[#EFECE6] border border-[#E4E0D8] transition-colors cursor-pointer flex items-center gap-3"
                >
                  <div className="p-1.5 rounded-xl bg-white border border-[#E4E0D8] shrink-0">
                    <GlassesDiagram frameKey={topFrameKey} active className="w-12 h-7" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-[#0F5C4D]">پیشنهاد اول عینک</div>
                    <div className="text-xs sm:text-sm font-bold text-[#161715] leading-snug">{topFrameShort}</div>
                  </div>
                </button>

                {stylePreference !== "female" && topBeardItem && (
                  <button
                    type="button"
                    onClick={onOpenBeardAdvisor}
                    className="text-right p-3.5 rounded-2xl bg-[#F6F5F1] hover:bg-[#EFECE6] border border-[#E4E0D8] transition-colors cursor-pointer flex items-center gap-3"
                  >
                    <div className="p-1 rounded-xl bg-white border border-[#E4E0D8] shrink-0">
                      <BeardDiagram styleKey={topBeardItem.key} active className="w-8 h-10" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-[#0F5C4D]">پیشنهاد اول ریش</div>
                      <div className="text-xs sm:text-sm font-bold text-[#161715] leading-snug">{topBeardShort}</div>
                    </div>
                  </button>
                )}

                {topHairItem && (
                  <button
                    type="button"
                    onClick={onOpenHairAdvisor || onStartNewScan}
                    className={`text-right p-3.5 rounded-2xl bg-[#F6F5F1] hover:bg-[#EFECE6] border border-[#E4E0D8] transition-colors cursor-pointer flex items-center gap-3 ${
                      stylePreference === "female" ? "sm:col-span-2" : ""
                    }`}
                  >
                    <div className="p-1 rounded-xl bg-white border border-[#E4E0D8] shrink-0">
                      <HairDiagram styleKey={topHairItem.key} active className="w-8 h-10" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-[#0F5C4D]">پیشنهاد اول مو</div>
                      <div className="text-xs sm:text-sm font-bold text-[#161715] leading-snug">{topHairShort}</div>
                    </div>
                  </button>
                )}
              </div>

              {/* AI Graceful Degradation / Error State with Cooldown & Retry Limit */}
              {!isAnalyzingAi && aiError && (
                <div
                  role="alert"
                  className={`mt-5 p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm ${
                    aiFallbackNotice
                      ? "bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]"
                      : "bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="font-semibold">
                        {aiFallbackNotice
                          ? "سرویس تحلیل هوشمند موقتاً شلوغ است؛ اما تحلیل دقیق هندسی چهره شما آماده است."
                          : "تکمیل تحلیل هوشمند ناموفق بود"}
                      </div>
                      <p className="text-xs leading-relaxed opacity-90">
                        {aiFallbackNotice
                          ? "پیشنهادهای مدل ریش، راهنمای عینک و مو و استایل بر اساس تشخیص هندسی شما به‌طور کامل در پایین صفحه در دسترس هستند."
                          : aiError}
                      </p>
                      {!aiFallbackNotice && (
                        <p className="text-xs leading-relaxed opacity-85">
                          پیشنهادهای ریش، عینک و مو بر اساس تحلیل هندسی چهره شما در پایین صفحه فعال هستند.
                        </p>
                      )}
                      {hasHitManualRetryLimit && (
                        <p className="text-xs font-medium leading-relaxed pt-1 border-t border-current/15">
                          بیش از {formatFaNumber(maxManualRetries)} بار تلاش مجدد انجام شد اما سرویس همچنان شلوغ است. لطفاً فعلاً از نتیجه دقیق هندسی استفاده کنید و چند دقیقه دیگر دوباره امتحان کنید.
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isRetryDisabled}
                    onClick={onRetryAi}
                    className={`shrink-0 min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-xl bg-white border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap disabled:opacity-55 disabled:cursor-not-allowed ${
                      aiFallbackNotice
                        ? "border-[#FCD34D] text-[#92400E] hover:bg-[#FEF3C7] cursor-pointer"
                        : "border-[#FECACA] text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                    }`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>
                      {retryCooldownSec > 0
                        ? `تلاش مجدد (${formatFaNumber(retryCooldownSec)} ثانیه)`
                        : "تلاش مجدد"}
                    </span>
                  </button>
                </div>
              )}

              {/* Main Morphometric Summary */}
              <p className="mt-5 text-base text-[#2D2F2B] leading-8">
                {aiAnalysis?.summary || shapeMeta.summary}
              </p>

              {/* Hairline & Photo Quality Notes */}
              {aiAnalysis?.hairlineObserved && (
                <div className="mt-4 pt-4 border-t border-[#EFEFEA] text-sm text-[#4A4C47]">
                  <span className="font-semibold text-[#141513]">مشاهده خط رویش و پیشانی: </span>
                  <span>{aiAnalysis.hairlineObserved}</span>
                </div>
              )}

              {aiAnalysis?.photoQualityNote && aiAnalysis.photoQualityNote.trim().length > 2 && (
                <div className="mt-3 text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-xl px-3.5 py-2.5 leading-relaxed">
                  نکته کیفیت تصویر: {aiAnalysis.photoQualityNote}
                </div>
              )}
            </div>

            {/* Key Traits Grid (AI traits or geometric fallback markers) */}
            {aiAnalysis?.keyTraits && aiAnalysis.keyTraits.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 pt-5 border-t border-[#EFEFEA]">
                {aiAnalysis.keyTraits.map((trait, idx) => (
                  <div key={idx}>
                    <div className="text-xs font-semibold text-[#0F5C4D] mb-1">
                      {trait.label}
                    </div>
                    <p className="text-sm text-[#3F413C] leading-relaxed">{trait.detail}</p>
                  </div>
                ))}
              </div>
            ) : (
              shapeMeta.keyMarkers.length > 0 && (
                <div className="pt-5 border-t border-[#EFEFEA]">
                  <div className="text-xs font-semibold text-[#0F5C4D] mb-2.5">
                    شاخص‌های کلیدی تشخیص هندسی
                  </div>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm text-[#3F413C] leading-relaxed">
                    {shapeMeta.keyMarkers.map((marker, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#0F5C4D] shrink-0 mt-1" />
                        <span>{marker}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            )}
          </div>
        </div>
      </section>

      {/* Anthropometric Breakdown + 7-Shape Scores */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Measured Proportions */}
        <section className="lg:col-span-7 atelier-card rounded-3xl p-5 sm:p-7">
          <div className="flex items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-lg font-bold text-[#141513]">
                اندازه‌گیری‌های هندسی چهره
              </h2>
              <p className="text-xs text-[#6B6D67] mt-0.5">
                {metrics
                  ? "استخراج‌شده از نقاط سه‌بعدی صورت با تصحیح نسبت تصویر"
                  : "الگوی تناسبات مرجع برای فرم تشخیص‌داده‌شده"}
              </p>
            </div>
            {metrics && (
              <span className="text-xs font-mono tabular-nums text-[#575854]">
                طول/عرض: {formatFaNumber(metrics.lengthToWidthRatio, 2)}
              </span>
            )}
          </div>

          {/* Horizontal Width Profile Bars */}
          <div className="space-y-4 mb-7">
            {(
              [
                {
                  label: "عرض پیشانی",
                  val: metrics?.widthProfile.forehead ?? shapeMeta.proportions.forehead,
                  color: "bg-[#2D2F2B]",
                },
                {
                  label: "عرض گونه‌ها",
                  val: metrics?.widthProfile.cheekbones ?? shapeMeta.proportions.cheekbones,
                  color: "bg-[#0F5C4D]",
                },
                {
                  label: "عرض خط فک",
                  val: metrics?.widthProfile.jawline ?? shapeMeta.proportions.jawline,
                  color: "bg-[#B45309]",
                },
                {
                  label: "عرض چانه",
                  val: metrics?.widthProfile.chin ?? shapeMeta.proportions.chin,
                  color: "bg-[#6B6D67]",
                },
              ] as const
            ).map((row) => (
              <div key={row.label}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="text-[#2D2F2B] font-medium">{row.label}</span>
                  <span className="font-mono tabular-nums text-xs text-[#575854]">
                    {formatFaNumber(row.val)}٪
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#EFEFEA] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${row.color} transition-all duration-500`}
                    style={{ width: `${Math.max(8, Math.min(100, row.val))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Exact Biometric Table */}
          {metrics && (
            <div className="border-t border-[#EFEFEA] pt-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <div className="text-xs text-[#6B6D67] mb-1">نسبت طول به عرض</div>
                <div className="text-lg font-bold font-mono tabular-nums text-[#141513]">
                  {formatFaNumber(metrics.lengthToWidthRatio, 2)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6B6D67] mb-1">زاویه استخوان فک</div>
                <div className="text-lg font-bold font-mono tabular-nums text-[#141513]">
                  {formatFaNumber(metrics.jawAngleDeg, 1)}°
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6B6D67] mb-1">نسبت فک به گونه</div>
                <div className="text-lg font-bold font-mono tabular-nums text-[#141513]">
                  {formatFaNumber(metrics.jawToCheekRatio * 100, 0)}٪
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6B6D67] mb-1">توازن سه‌بخش عمودی</div>
                <div className="text-sm font-bold font-mono tabular-nums text-[#141513] mt-1">
                  {formatFaNumber(metrics.facialThirds[0])} / {formatFaNumber(metrics.facialThirds[1])} / {formatFaNumber(metrics.facialThirds[2])}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 7-Shape Similarity Ranking */}
        <section className="lg:col-span-5 atelier-card rounded-3xl p-5 sm:p-7">
          <h2 className="text-lg font-bold text-[#141513] mb-1">
            میزان تطابق با ۷ فرم استاندارد
          </h2>
          <p className="text-xs text-[#6B6D67] mb-6">
            مقایسه نزدیکی هندسی چهره شما با تمام فرم‌های اصلی
          </p>

          <div className="space-y-3.5">
            {rankedScores.map((item, idx) => {
              const meta = FACE_SHAPES[item.shape];
              if (!meta) return null;
              const isTop = idx === 0;
              return (
                <div key={item.shape} className="flex items-center gap-3">
                  <div className="w-28 shrink-0 text-sm font-medium text-[#141513] truncate">
                    {meta.nameFa}
                  </div>
                  <div className="flex-1 h-2 rounded-full bg-[#EFEFEA] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isTop ? "bg-[#0F5C4D]" : "bg-[#B8BAB3]"
                      }`}
                      style={{ width: `${Math.max(4, Math.min(100, item.score))}%` }}
                    />
                  </div>
                  <div
                    className={`w-10 text-left text-xs font-mono tabular-nums shrink-0 ${
                      isTop ? "font-bold text-[#0F5C4D]" : "text-[#575854]"
                    }`}
                  >
                    {formatFaNumber(item.score)}٪
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Unified Tabbed Personalized Recommendations Hub */}
      <section className="atelier-card rounded-3xl p-5 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#EFEFEA]">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#141513]">
              پیشنهادهای اختصاصی برای فرم صورت {shapeMeta.nameFa}
            </h2>
            <p className="text-xs sm:text-sm text-[#575854] mt-1">
              تنظیم‌شده بر اساس عرض گونه‌ها، خط فک و تناسبات چهره شما
            </p>
          </div>

          {/* Style Mode Switcher */}
          <div
            role="radiogroup"
            aria-label="تغییر سبک پیشنهادها"
            className="grid grid-cols-3 gap-1 p-1 bg-[#F2F2EE] rounded-xl shrink-0"
          >
            {(
              [
                { id: "neutral", label: "عمومی" },
                { id: "female", label: "زنانه" },
                { id: "male", label: "مردانه" },
              ] as const
            ).map((opt) => {
              const active = stylePreference === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={isAnalyzingAi}
                  onClick={() => onChangeStyleAndReanalyze(opt.id)}
                  className={`min-h-[44px] sm:min-h-[40px] px-3.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${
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

        {/* Clean Underline Tab Switcher */}
        <div
          role="tablist"
          aria-label="بخش‌های پیشنهاد استایل"
          className="flex items-center gap-2 sm:gap-6 border-b border-[#EFEFEA] overflow-x-auto"
        >
          {recTabs.map((tab) => {
            const Icon = tab.icon;
            const active = recTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRecTab(tab.id)}
                className={`min-h-[46px] px-2 sm:px-3 pb-3 -mb-px border-b-2 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? "border-[#0F5C4D] text-[#141513]"
                    : "border-transparent text-[#575854] hover:text-[#141513]"
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? "text-[#0F5C4D]" : "text-[#6B6D67]"}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Panel 1: Beard Recommendations */}
        {recTab === "beard" && stylePreference !== "female" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-semibold text-[#0F5C4D]">
                {aiBeardGuide
                  ? "نسخه اختصاصی مدل ریش بر اساس تصویر و زوایای فک شما"
                  : `مدل‌های ریش متناسب با فرم صورت ${shapeMeta.nameFa}`}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {aiBeardGuide?.barberSummary && (
                  <button
                    type="button"
                    onClick={() => handleCopyBarberNote(aiBeardGuide.barberSummary)}
                    className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F2F2EE] hover:bg-[#E7E7E1] text-[#141513] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {copiedBarber ? (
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
                <button
                  type="button"
                  onClick={onOpenBeardAdvisor}
                  className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-xl border border-[#E5E5E0] hover:bg-[#F7F7F5] text-[#0F5C4D] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>مشاهده همه مدل‌های ریش</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {aiBeardGuide?.barberSummary && (
              <div className="p-4 rounded-2xl bg-[#F7F7F5] text-sm text-[#2D2F2B] leading-relaxed">
                <span className="font-semibold text-[#141513]">دستورالعمل کوتاه برای آرایشگر: </span>
                {aiBeardGuide.barberSummary}
              </div>
            )}

            {aiBeardGuide && aiBeardGuide.recommendedBeards.length > 0 ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {aiBeardGuide.recommendedBeards.map((beard, idx) => (
                    <article
                      key={`${beard.styleKey}-${idx}`}
                      className="flex items-start gap-4 pb-5 border-b border-[#EFEFEA] last:border-b-0 md:[&:nth-last-child(2):nth-child(odd)]:border-b-0"
                    >
                      <div className="shrink-0 p-2 rounded-2xl bg-[#F7F7F5] border border-[#EFEFEA]">
                        <BeardDiagram
                          styleKey={beard.styleKey}
                          active={idx === 0}
                          className="w-16 h-22 sm:w-18 sm:h-24"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="text-base font-bold text-[#141513]">{beard.name}</h3>
                          <span className="text-xs font-mono tabular-nums font-semibold text-[#0F5C4D] shrink-0">
                            تناسب {formatFaNumber(beard.matchPercent)}٪
                          </span>
                        </div>
                        <p className="text-sm text-[#3F413C] leading-relaxed">{beard.whyItWorks}</p>
                        <div className="text-xs text-[#575854] space-y-1 pt-1 leading-relaxed">
                          <div>
                            <span className="font-semibold text-[#141513]">اندازه اصلاح: </span>
                            {beard.trimSpec}
                          </div>
                          <div>
                            <span className="font-semibold text-[#141513]">خط گونه و گردن: </span>
                            {beard.cheekAndNeckLine}
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                {aiBeardGuide.avoidBeards.length > 0 && (
                  <div className="pt-4 border-t border-[#EFEFEA]">
                    <div className="text-xs font-semibold text-[#6B6D67] mb-3">
                      مدل‌های ریشی که کمتر پیشنهاد می‌شوند
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {aiBeardGuide.avoidBeards.map((avoid, idx) => (
                        <div key={idx} className="flex items-start gap-2.5 text-sm text-[#575854]">
                          <X className="w-4 h-4 text-[#991B1B] shrink-0 mt-1" />
                          <div>
                            <span className="font-semibold text-[#2D2F2B]">{avoid.name}: </span>
                            <span>{avoid.reason}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {fallbackBeards.recommended.slice(0, 4).map((beard, idx) => (
                  <article
                    key={beard.key}
                    className="flex items-start gap-4 pb-5 border-b border-[#EFEFEA] last:border-b-0 md:[&:nth-last-child(2):nth-child(odd)]:border-b-0"
                  >
                    <div className="shrink-0 p-2 rounded-2xl bg-[#F7F7F5] border border-[#EFEFEA]">
                      <BeardDiagram
                        styleKey={beard.key}
                        active={idx === 0}
                        className="w-16 h-22 sm:w-18 sm:h-24"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="text-xs text-[#575854]">{beard.lengthLabelFa}</div>
                      <h3 className="text-base font-bold text-[#141513]">{beard.nameFa}</h3>
                      <p className="text-sm text-[#3F413C] leading-relaxed">
                        {beard.shapeBenefit[finalShapeId] || beard.description}
                      </p>
                      <div className="text-xs text-[#575854] pt-1">
                        گونه‌ها: {beard.cheeksMm} · چانه: {beard.chinMm}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab Panel 2: Eyewear Recommendations */}
        {recTab === "glasses" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-semibold text-[#0F5C4D]">
                {aiGlassesGuide
                  ? "پیشنهاد اختصاصی فریم عینک بر اساس عرض گونه‌ها و خط ابرو"
                  : `فریم‌های عینک متناسب با فرم صورت ${shapeMeta.nameFa}`}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {aiGlassesGuide?.opticianSummary && (
                  <button
                    type="button"
                    onClick={() => handleCopyOpticianNote(aiGlassesGuide.opticianSummary)}
                    className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F2F2EE] hover:bg-[#E7E7E1] text-[#141513] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {copiedOptician ? (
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
                <button
                  type="button"
                  onClick={onOpenGlassesAdvisor}
                  className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-xl border border-[#E5E5E0] hover:bg-[#F7F7F5] text-[#0F5C4D] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>راهنمای کامل عینک</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {aiGlassesGuide?.opticianSummary && (
              <div className="p-4 rounded-2xl bg-[#F7F7F5] text-sm text-[#2D2F2B] leading-relaxed">
                <span className="font-semibold text-[#141513]">خلاصه برای عینک‌سازی: </span>
                {aiGlassesGuide.opticianSummary}
              </div>
            )}

            {aiGlassesGuide && aiGlassesGuide.recommendedFrames.length > 0 ? (
              <>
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
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="text-base font-bold text-[#141513]">{frame.name}</h3>
                          <span className="text-xs font-mono tabular-nums font-semibold text-[#0F5C4D] shrink-0">
                            تناسب {formatFaNumber(frame.matchPercent)}٪
                          </span>
                        </div>
                        <div className="text-xs text-[#575854]">{frame.usageType}</div>
                        <p className="text-sm text-[#3F413C] leading-relaxed">{frame.whyItWorks}</p>
                        <div className="text-xs text-[#575854] pt-1 leading-relaxed">
                          <span className="font-semibold text-[#141513]">سایز و پل بینی: </span>
                          {frame.sizeAndBridgeTip}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                {aiGlassesGuide.avoidFrames.length > 0 && (
                  <div className="pt-4 border-t border-[#EFEFEA]">
                    <div className="text-xs font-semibold text-[#6B6D67] mb-3">
                      فریم‌هایی که کمتر پیشنهاد می‌شوند
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {aiGlassesGuide.avoidFrames.map((avoid, idx) => (
                        <div key={idx} className="flex items-start gap-2.5 text-sm text-[#575854]">
                          <X className="w-4 h-4 text-[#991B1B] shrink-0 mt-1" />
                          <div>
                            <span className="font-semibold text-[#2D2F2B]">{avoid.name}: </span>
                            <span>{avoid.reason}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {fallbackFrames.recommended.slice(0, 4).map((frame, idx) => (
                  <article
                    key={frame.key}
                    className="flex flex-col sm:flex-row items-start gap-4 pb-5 border-b border-[#EFEFEA] last:border-b-0 md:[&:nth-last-child(2):nth-child(odd)]:border-b-0"
                  >
                    <div className="shrink-0 p-3 rounded-2xl bg-[#F7F7F5] border border-[#EFEFEA] w-full sm:w-28 flex items-center justify-center">
                      <GlassesDiagram
                        frameKey={frame.key}
                        active={idx === 0}
                        className="w-24 h-14"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="text-xs text-[#575854]">{frame.usageLabelFa}</div>
                      <h3 className="text-base font-bold text-[#141513]">{frame.nameFa}</h3>
                      <p className="text-sm text-[#3F413C] leading-relaxed">
                        {frame.shapeBenefit[finalShapeId] || frame.description}
                      </p>
                      <div className="text-xs text-[#575854] pt-1">{frame.lensSizeGuide}</div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab Panel 3: Hair & Overall Styling Blueprint (AI or immediate geometric fallback) */}
        {recTab === "style" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-semibold text-[#0F5C4D]">
                {aiAnalysis?.styling
                  ? "پیشنهاد اختصاصی مدل مو، اکسسوری و یقه لباس بر اساس تحلیل ترکیبی"
                  : `پیشنهادهای مدل مو، اکسسوری و یقه لباس بر اساس تشخیص هندسی فرم ${shapeMeta.nameFa}`}
              </div>
              {onOpenHairAdvisor && (
                <button
                  type="button"
                  onClick={onOpenHairAdvisor}
                  className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-xl border border-[#E5E5E0] hover:bg-[#F7F7F5] text-[#0F5C4D] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>مشاهده همه مدل‌های مو</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {fallbackHairstyles.recommended.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pb-6 border-b border-[#EFEFEA]">
                {fallbackHairstyles.recommended.slice(0, 4).map((hair, idx) => (
                  <article key={hair.key} className="flex items-start gap-3.5">
                    <div className="shrink-0 p-2 rounded-2xl bg-[#F7F7F5] border border-[#EFEFEA]">
                      <HairDiagram
                        styleKey={hair.key}
                        active={idx === 0}
                        className="w-14 h-20"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-xs text-[#575854]">
                        {hair.lengthLabelFa} · {hair.texturesLabelFa}
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-[#141513]">{hair.nameFa}</h3>
                      <p className="text-xs sm:text-sm text-[#3F413C] leading-relaxed">
                        {hair.shapeBenefit[finalShapeId] || hair.description}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Hairstyles */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-base font-bold text-[#141513]">
                  <Scissors className="w-4 h-4 text-[#0F5C4D]" />
                  <h3>مدل موی مناسب</h3>
                </div>
                <ul className="space-y-2.5 text-sm text-[#2D2F2B] leading-relaxed">
                  {resolvedStyling.hairstylesGood.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#0F5C4D] shrink-0 mt-1" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                {resolvedStyling.hairstylesAvoid.length > 0 && (
                  <div className="pt-4 border-t border-[#EFEFEA]">
                    <div className="text-xs font-semibold text-[#6B6D67] mb-2">
                      مدل موهایی که کمتر توصیه می‌شوند
                    </div>
                    <ul className="space-y-2 text-sm text-[#575854] leading-relaxed">
                      {resolvedStyling.hairstylesAvoid.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <X className="w-4 h-4 text-[#991B1B] shrink-0 mt-1" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Grooming / Makeup & Necklines */}
              <div className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-base font-bold text-[#141513]">
                    <Sparkles className="w-4 h-4 text-[#0F5C4D]" />
                    <h3>
                      {stylePreference === "female"
                        ? "کانتورینگ، ابرو و گوشواره"
                        : "تعادل‌بخشی بصری و جزئیات چهره"}
                    </h3>
                  </div>
                  <ul className="space-y-2.5 text-sm text-[#2D2F2B] leading-relaxed">
                    {resolvedStyling.groomingOrMakeup.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#0F5C4D] shrink-0 mt-1" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-4 pt-5 border-t border-[#EFEFEA]">
                  <div className="flex items-center gap-2 text-base font-bold text-[#141513]">
                    <Shirt className="w-4 h-4 text-[#0F5C4D]" />
                    <h3>مدل یقه لباس متناسب</h3>
                  </div>
                  <ul className="space-y-2.5 text-sm text-[#2D2F2B] leading-relaxed">
                    {resolvedStyling.necklines.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#0F5C4D] shrink-0 mt-1" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Instant Virtual Frame Try-On Modal directly from Report */}
      <GlassesTryOnModal
        frameKey={tryOnFrameKey}
        userImageDataUrl={imageDataUrl}
        userKeypoints={geometric?.keypoints ?? null}
        onChangeFrame={(nextKey) => setTryOnFrameKey(nextKey)}
        onClose={() => setTryOnFrameKey(null)}
      />
    </div>
  );
}
