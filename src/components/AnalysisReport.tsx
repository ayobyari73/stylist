import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Glasses,
  Loader2,
  MessageSquareHeart,
  Phone,
  RefreshCw,
  Scissors,
  Send,
  Share2,
  ShieldCheck,
  Shirt,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { getBeardsForFaceShape } from "../data/beardStyles";
import { getFramesForFaceShape } from "../data/glassesStyles";
import { getHairstylesForFaceShape } from "../data/hairStyles";
import { FACE_SHAPES, formatFaNumber } from "../data/faceShapes";
import { getGeometricStylingFallback } from "../data/geometricStyling";
import {
  downloadPersonalStyleCard,
  generateStyleCardBlob,
  StyleCardStepItem,
} from "../lib/styleCardGenerator";
import { isValidPhoneNumber, normalizePhoneNumber } from "../lib/storage";
import { logBehavior } from "../lib/behaviorLogger";
import {
  APP_SHARE_TAGLINE,
  TELEGRAM_CHANNEL_HANDLE,
  TELEGRAM_CHANNEL_URL,
} from "../config/brand";
import {
  AiFaceAnalysis,
  FaceShapeId,
  GeometricAssessment,
  GlassesFrameKey,
  LandmarkKeypoints,
  StylePreference,
  UserProfile,
  isChildUser,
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
  userProfile?: UserProfile | null;
  onSavePhone?: (phone: string) => void;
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
  userProfile = null,
  onSavePhone,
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
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [downloadingCard, setDownloadingCard] = useState(false);
  const [sharingCard, setSharingCard] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [tryOnFrameKey, setTryOnFrameKey] = useState<GlassesFrameKey | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  // Save result with phone number
  const [phoneInput, setPhoneInput] = useState<string>(userProfile?.phone ?? "");
  const [phoneStatus, setPhoneStatus] = useState<"idle" | "saving" | "saved" | "offline_saved" | "error">(() =>
    userProfile?.phone ? "saved" : "idle"
  );
  const [phoneError, setPhoneError] = useState<string | null>(null);

  // Quick feedback modal / state
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState<number>(5);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [feedbackStatus, setFeedbackStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const isChild = isChildUser(userProfile);
  const effectiveGender: "male" | "female" =
    userProfile?.gender ?? (stylePreference === "female" ? "female" : "male");
  const hideBeard = isChild || effectiveGender === "female";

  const [recTab, setRecTab] = useState<RecommendationTab>(
    hideBeard ? "glasses" : "beard"
  );

  useEffect(() => {
    if (hideBeard && recTab === "beard") {
      setRecTab("glasses");
    }
  }, [hideBeard, recTab]);

  useEffect(() => {
    if (userProfile?.phone && !phoneInput) {
      setPhoneInput(userProfile.phone);
      setPhoneStatus("saved");
    }
  }, [userProfile?.phone, phoneInput]);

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
              با دوربین یا عکس گالری شروع کنید تا فرم صورت و ۳ پیشنهاد شخصی‌سازی‌شده در چند ثانیه آماده شود؛ یا اگر فعلاً عکس ندارید، فرم خود را در ۱۰ ثانیه انتخاب کنید.
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs text-[#3F413C] mb-6">
              <div className="p-2.5 rounded-xl bg-[#F6F5F1] font-medium">محاسبه ۴۷۸ نقطه چهره</div>
              <div className="p-2.5 rounded-xl bg-[#F6F5F1] font-medium">تست مجازی ۱۸ فریم عینک</div>
              <div className="p-2.5 rounded-xl bg-[#F6F5F1] font-medium">فیلتر هوشمند سن و جنسیت</div>
              <div className="p-2.5 rounded-xl bg-[#F6F5F1] font-medium">کارت قابل ذخیره و اشتراک</div>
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
  const effectiveCatalogPref: StylePreference = isChild
    ? "neutral"
    : userProfile?.gender ?? stylePreference;
  const fallbackBeards = getBeardsForFaceShape(finalShapeId);
  const fallbackFrames = getFramesForFaceShape(finalShapeId);
  const fallbackHairstyles = getHairstylesForFaceShape(finalShapeId, effectiveCatalogPref);
  const fallbackStyling = getGeometricStylingFallback(finalShapeId, effectiveCatalogPref);
  const aiBeardGuide = !hideBeard ? aiAnalysis?.beardGuide ?? null : null;
  const aiGlassesGuide = aiAnalysis?.glassesGuide ?? null;
  const resolvedStyling = aiAnalysis?.styling ?? fallbackStyling;
  const hasHitManualRetryLimit = manualRetryCount >= maxManualRetries;
  const isRetryDisabled = isAnalyzingAi || retryCooldownSec > 0;

  const audienceBadge = isChild
    ? `کودک${userProfile?.age ? ` · ${formatFaNumber(userProfile.age)} سال` : ""}`
    : effectiveGender === "female"
      ? `خانم${userProfile?.age ? ` · ${formatFaNumber(userProfile.age)} سال` : ""}`
      : `آقا${userProfile?.age ? ` · ${formatFaNumber(userProfile.age)} سال` : ""}`;

  const topFrameObj = fallbackFrames.recommended[0] ?? null;
  const aiTopFrame = aiGlassesGuide?.recommendedFrames?.[0] ?? null;
  const topFrameKey: GlassesFrameKey = aiTopFrame?.frameKey ?? topFrameObj?.key ?? "rectangular";
  const topFrameName = isChild
    ? `${(aiTopFrame?.name ?? topFrameObj?.nameFa ?? "فریم گرد انعطاف‌پذیر").replace(/\s*\([^)]*\)\s*/g, "").trim()} (سایز کودک)`
    : aiTopFrame?.name ?? topFrameObj?.nameFa ?? "فریم مستطیلی";
  const topFrameShort = topFrameName.replace(/\s*\([^)]*\)\s*/g, "").trim();
  const topFrameFact = isChild
    ? "سایز سبک و انعطاف‌پذیر ۴۰ تا ۴۶ میلی‌متر با لولاهای مقاوم تا بدون فشار روی بینی، تناسب صورت را حفظ کند."
    : aiTopFrame?.whyItWorks ||
      topFrameObj?.shapeBenefit?.[finalShapeId] ||
      topFrameObj?.description ||
      "با ایجاد تعادل بین عرض گونه‌ها و خط فک، فرم صورت را متناسب‌تر نشان می‌دهد.";
  const topFrameTip = isChild
    ? "عرض لنز ۴۰ تا ۴۶ میلی‌متر · دسته منعطف و سبک"
    : aiTopFrame?.sizeAndBridgeTip ?? topFrameObj?.lensSizeGuide ?? undefined;

  const topBeardItem = fallbackBeards.recommended[0] ?? null;
  const aiTopBeard = aiBeardGuide?.recommendedBeards?.[0] ?? null;
  const topBeardName = hideBeard ? undefined : aiTopBeard?.name ?? topBeardItem?.nameFa ?? undefined;
  const topBeardShort = topBeardName?.replace(/\s*\([^)]*\)\s*/g, "").trim() ?? "ریش مرتب";
  const topBeardFact =
    aiTopBeard?.whyItWorks ||
    topBeardItem?.shapeBenefit?.[finalShapeId] ||
    topBeardItem?.description ||
    "با تنظیم حجم ریش در ناحیه چانه و فک، زاویه طبیعی صورت متوازن‌تر می‌شود.";

  const topHairItem = fallbackHairstyles.recommended[0] ?? null;
  const topHairName = isChild
    ? "مدل موی کوتاه و راحت کودکانه"
    : topHairItem?.nameFa ?? "مدل موی متعادل";
  const topHairShort = isChild
    ? "کوتاه و راحت کودکانه"
    : topHairName.replace(/\s*\([^)]*\)\s*/g, "").trim();
  const topHairFact = isChild
    ? "مدل مرتب با چتری سبک یا طرفین جمع‌شده که پیشانی را باز می‌گذارد و مزاحم بازی و مطالعه نیست."
    : topHairItem?.shapeBenefit?.[finalShapeId] ||
      topHairItem?.description ||
      "تنظیم حجم بالا و کناره‌های مو باعث تعادل بصری بین پیشانی و خط فک می‌شود.";

  const femaleAccentTitle = (resolvedStyling.groomingOrMakeup[0] ?? "ابروی نرم و گوشواره متعادل")
    .split("،")[0]
    .split(":")[0]
    .trim();
  const femaleAccentFact =
    resolvedStyling.groomingOrMakeup[0] ||
    resolvedStyling.necklines[0] ||
    "انتخاب یقه و اکسسوری متضاد با خط فک، تعادل طبیعی صورت را برجسته‌تر نشان می‌دهد.";

  // Build exact 3 personalized steps for both the zero-scroll UI AND the downloadable share card
  const personalSteps: StyleCardStepItem[] = isChild
    ? [
        { badge: "۰۱ · عینک ایمن کودک", title: topFrameShort, fact: topFrameFact },
        { badge: "۰۲ · مدل موی راحت", title: topHairShort, fact: topHairFact },
        {
          badge: "۰۳ · راحتی و حریم خصوصی",
          title: "فیت نرم و ایمن روی بینی",
          fact: "فریم‌های با پد بینی نرم و وزن کم انتخاب شوند؛ تصویر کودک روی سرور ذخیره نمی‌شود.",
        },
      ]
    : effectiveGender === "female"
      ? [
          { badge: "۰۱ · عینک مناسب", title: topFrameShort, fact: topFrameFact },
          { badge: "۰۲ · مدل موی مناسب", title: topHairShort, fact: topHairFact },
          {
            badge: "۰۳ · ابرو، اکسسوری و یقه",
            title: femaleAccentTitle.length > 34 ? "توازن ابرو و یقه لباس" : femaleAccentTitle,
            fact: femaleAccentFact,
          },
        ]
      : [
          { badge: "۰۱ · عینک مناسب", title: topFrameShort, fact: topFrameFact },
          { badge: "۰۲ · مدل ریش مناسب", title: topBeardShort, fact: topBeardFact },
          { badge: "۰۳ · مدل موی مناسب", title: topHairShort, fact: topHairFact },
        ];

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

  const shareText = `${APP_SHARE_TAGLINE}\nفرم صورت من: ${shapeMeta.nameFa}\n۱. ${personalSteps[0].title}\n۲. ${personalSteps[1].title}\n۳. ${personalSteps[2].title}`;
  const shareUrl = typeof window !== "undefined" ? window.location.origin : "https://rokhsanj.ir";
  const telegramShareHref = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`;

  const cardPayload = {
    shapeId: finalShapeId,
    confidence: finalConfidence,
    stylePreference: effectiveCatalogPref,
    userProfile,
    steps: personalSteps,
    topGlassesName: topFrameShort,
    topGlassesTip: topFrameTip,
    topBeardName: !hideBeard ? topBeardShort : undefined,
    topHairName: topHairShort,
    lengthToWidthRatio: metrics?.lengthToWidthRatio,
    jawAngleDeg: metrics?.jawAngleDeg,
    summaryText: aiAnalysis?.summary || shapeMeta.summary,
    userImageDataUrl: imageDataUrl,
  };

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

  const handleCopyAllSummary = async () => {
    const lines = [
      `خلاصه استایل شخصی رخ‌سنج${userProfile?.name ? ` برای ${userProfile.name}` : ""} — فرم صورت ${shapeMeta.nameFa}`,
      ...personalSteps.map((s) => `${s.badge}: ${s.title} — ${s.fact}`),
      ...(aiBeardGuide?.barberSummary && !hideBeard ? [`راهنمای آرایشگر: ${aiBeardGuide.barberSummary}`] : []),
      ...(aiGlassesGuide?.opticianSummary ? [`راهنمای عینک‌ساز: ${aiGlassesGuide.opticianSummary}`] : []),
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
      await downloadPersonalStyleCard(cardPayload);
      logBehavior({
        category: "interaction",
        section: "نتیجه تحلیل",
        action: "دانلود کارت استایل PNG",
      });
    } finally {
      setDownloadingCard(false);
    }
  };

  const handleShareCard = async () => {
    if (sharingCard) return;
    setSharingCard(true);
    try {
      const canNativeFileShare =
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof File !== "undefined";

      if (canNativeFileShare) {
        try {
          const blob = await generateStyleCardBlob(cardPayload);
          if (blob) {
            const file = new File([blob], `rokhsanj-${finalShapeId}.png`, { type: "image/png" });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
              await navigator.share({
                title: `کارت استایل رخ‌سنج — ${shapeMeta.nameFa}`,
                text: shareText,
                files: [file],
              });
              logBehavior({
                category: "interaction",
                section: "نتیجه تحلیل",
                action: "اشتراک‌گذاری کارت با Web Share API",
              });
              return;
            }
          }
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") {
            return;
          }
        }
      }
      setShareModalOpen(true);
    } finally {
      setSharingCard(false);
    }
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      setCopiedShareLink(true);
      setTimeout(() => setCopiedShareLink(false), 2000);
    } catch {
      // Ignore
    }
  };

  const handleSavePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizePhoneNumber(phoneInput);
    if (!isValidPhoneNumber(norm)) {
      setPhoneError("شماره تلفن معتبر وارد کنید (مثلاً 09123456789).");
      setPhoneStatus("error");
      return;
    }
    setPhoneError(null);
    setPhoneStatus("saving");
    onSavePhone?.(norm);
    setPhoneInput(norm);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: norm,
          name: userProfile?.name || "کاربر رخ‌سنج",
          age: userProfile?.age ?? null,
          gender: isChild ? "child" : effectiveGender,
          faceShape: finalShapeId,
          confidence: finalConfidence,
          source: isManualOnly ? "quick_shape" : "scan",
        }),
      });
      if (res.ok) {
        setPhoneStatus("saved");
        logBehavior({
          category: "interaction",
          section: "نتیجه تحلیل",
          action: "ثبت شماره تلفن برای ذخیره نتیجه",
          details: `فرم ${shapeMeta.nameFa}`,
        });
      } else {
        setPhoneStatus("offline_saved");
      }
    } catch {
      setPhoneStatus("offline_saved");
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (feedbackMessage.trim().length < 2) return;
    setFeedbackStatus("sending");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating: feedbackRating,
          message: feedbackMessage.trim(),
          name: userProfile?.name || "",
          phone: phoneStatus === "saved" || phoneStatus === "offline_saved" ? phoneInput : "",
          faceShape: finalShapeId,
        }),
      });
      if (res.ok) {
        setFeedbackStatus("sent");
        logBehavior({
          category: "interaction",
          section: "نتیجه تحلیل",
          action: `ارسال بازخورد کاربر (امتیاز ${feedbackRating})`,
        });
      } else {
        setFeedbackStatus("error");
      }
    } catch {
      setFeedbackStatus("error");
    }
  };

  const recTabs: { id: RecommendationTab; label: string; icon: typeof Scissors }[] = hideBeard
    ? [
        { id: "glasses", label: isChild ? "عینک‌های ایمن کودک" : "راهنمای عینک", icon: Glasses },
        { id: "style", label: isChild ? "مدل موی کودک" : "مو و استایل", icon: Sparkles },
      ]
    : [
        { id: "beard", label: "مدل ریش", icon: Scissors },
        { id: "glasses", label: "راهنمای عینک", icon: Glasses },
        { id: "style", label: "مو و استایل", icon: Sparkles },
      ];

  return (
    <div className="space-y-4 sm:space-y-5 animate-atelier-in">
      {/* Compact Single-Screen Personal Result Card (Fits above the fold without scrolling) */}
      <section className="atelier-card rounded-3xl p-4 sm:p-6 space-y-4">
        {/* Compact Header Strip */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3.5 pb-4 border-b border-[#EFEFEA]">
          <div className="flex items-center gap-3.5 min-w-0">
            {/* Compact thumbnail / reference portrait */}
            <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-2xl overflow-hidden bg-[#ECE9E2] border border-[#E4E0D8] shrink-0 flex items-center justify-center">
              {imageDataUrl ? (
                <img
                  src={imageDataUrl}
                  alt="تصویر ثبت‌شده برای تحلیل فرم صورت"
                  className="w-full h-full object-cover"
                />
              ) : manualRefPhoto ? (
                <img
                  src={manualRefPhoto}
                  alt={`پرتره مرجع فرم صورت ${shapeMeta.nameFa}`}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <ShapeDiagram shape={finalShapeId} active className="w-12 h-16" />
              )}
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                <span className="px-2.5 py-0.5 rounded-full bg-[#EDF4F2] text-[#0F5C4D]">
                  {audienceBadge}
                </span>
                {!isManualOnly && finalConfidence > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#F6F5F1] text-[#555650] tabular-nums">
                    اطمینان {formatFaNumber(finalConfidence)}٪
                  </span>
                )}
                {(isDetectingGeometry || isAnalyzingAi) && (
                  <span className="inline-flex items-center gap-1 text-[#0F5C4D]">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>{isDetectingGeometry ? "در حال محاسبه..." : "تکمیل هوشمند..."}</span>
                  </span>
                )}
              </div>

              <h1 className="text-xl sm:text-2xl font-extrabold text-[#141513] tracking-tight leading-snug">
                {userProfile?.name ? `پیشنهاد اختصاصی ${userProfile.name}: ` : ""}
                فرم صورت {shapeMeta.nameFa}
              </h1>

              <p className="text-xs sm:text-sm text-[#575854] leading-snug line-clamp-1">
                {shapeMeta.shortTag}
                {secondaryMeta ? ` · گرایش ثانویه به ${secondaryMeta.nameFa}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onStartNewScan}
              className="min-h-[38px] px-3 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E3DA] text-[#161715] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5 text-[#0F5C4D]" />
              <span>اسکن مجدد</span>
            </button>
          </div>
        </div>

        {/* AI Graceful Notice (Compact) */}
        {!isAnalyzingAi && aiError && (
          <div
            role="alert"
            className="px-3.5 py-2.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-xs flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>
                {aiFallbackNotice
                  ? "تحلیل هندسی دقیق آماده است (سرویس هوشمند موقتاً شلوغ است)."
                  : aiError}
              </span>
            </div>
            <button
              type="button"
              disabled={isRetryDisabled}
              onClick={onRetryAi}
              className="px-2.5 py-1 rounded-lg bg-white border border-[#FCD34D] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-55"
            >
              <RefreshCw className="w-3 h-3" />
              <span>
                {retryCooldownSec > 0
                  ? `${formatFaNumber(retryCooldownSec)} ثانیه`
                  : "تلاش مجدد"}
              </span>
            </button>
          </div>
        )}

        {/* EXACT 3 PERSONALIZED OUTPUTS (SINGLE ROW, ZERO SCROLL) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Step 1 Card: Eyewear */}
          <article className="p-4 rounded-2xl bg-[#FBFBF9] border border-[#E4E0D8] flex flex-col justify-between gap-3 hover:border-[#0F5C4D]/45 transition-colors">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#A87F43]">
                  {personalSteps[0].badge}
                </span>
                <div className="px-2 py-1 rounded-lg bg-white border border-[#ECE9E2]">
                  <GlassesDiagram frameKey={topFrameKey} active className="w-12 h-6" />
                </div>
              </div>
              <h2 className="text-base font-extrabold text-[#161715] leading-snug">
                {personalSteps[0].title}
              </h2>
              <p className="text-xs text-[#4A4C47] leading-relaxed">
                <span className="font-bold text-[#0F5C4D]">چرا می‌آید؟ </span>
                {personalSteps[0].fact}
              </p>
            </div>
            <div className="flex items-center gap-2 pt-1">
              {canTryOn ? (
                <button
                  type="button"
                  onClick={() => setTryOnFrameKey(topFrameKey)}
                  className="flex-1 min-h-[36px] px-3 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>تست روی عکس</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenGlassesAdvisor}
                  className="flex-1 min-h-[36px] px-3 rounded-xl bg-[#EDF4F2] hover:bg-[#DCEBE6] text-[#0F5C4D] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Glasses className="w-3.5 h-3.5" />
                  <span>مدل‌های بیشتر</span>
                </button>
              )}
            </div>
          </article>

          {/* Step 2 Card: Beard (male adult) OR Hair (female / child) */}
          <article className="p-4 rounded-2xl bg-[#FBFBF9] border border-[#E4E0D8] flex flex-col justify-between gap-3 hover:border-[#0F5C4D]/45 transition-colors">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#A87F43]">
                  {personalSteps[1].badge}
                </span>
                <div className="p-1 rounded-lg bg-white border border-[#ECE9E2]">
                  {!hideBeard && topBeardItem ? (
                    <BeardDiagram styleKey={topBeardItem.key} active className="w-8 h-9" />
                  ) : topHairItem ? (
                    <HairDiagram styleKey={topHairItem.key} active className="w-8 h-9" />
                  ) : (
                    <Scissors className="w-5 h-5 text-[#0F5C4D]" />
                  )}
                </div>
              </div>
              <h2 className="text-base font-extrabold text-[#161715] leading-snug">
                {personalSteps[1].title}
              </h2>
              <p className="text-xs text-[#4A4C47] leading-relaxed">
                <span className="font-bold text-[#0F5C4D]">چرا می‌آید؟ </span>
                {personalSteps[1].fact}
              </p>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={!hideBeard ? onOpenBeardAdvisor : onOpenHairAdvisor || onOpenGlassesAdvisor}
                className="flex-1 min-h-[36px] px-3 rounded-xl bg-[#EDF4F2] hover:bg-[#DCEBE6] text-[#0F5C4D] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{!hideBeard ? "جزئیات ریش" : "مدل‌های بیشتر مو"}</span>
              </button>
            </div>
          </article>

          {/* Step 3 Card: Hair (male adult) OR Brows/Neckline (female) OR Comfort/Privacy (child) */}
          <article className="p-4 rounded-2xl bg-[#FBFBF9] border border-[#E4E0D8] flex flex-col justify-between gap-3 hover:border-[#0F5C4D]/45 transition-colors">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#A87F43]">
                  {personalSteps[2].badge}
                </span>
                <div className="p-1.5 rounded-lg bg-white border border-[#ECE9E2]">
                  {isChild ? (
                    <ShieldCheck className="w-5 h-5 text-[#0F5C4D]" />
                  ) : effectiveGender === "female" ? (
                    <Shirt className="w-5 h-5 text-[#0F5C4D]" />
                  ) : topHairItem ? (
                    <HairDiagram styleKey={topHairItem.key} active className="w-8 h-9" />
                  ) : (
                    <Sparkles className="w-5 h-5 text-[#0F5C4D]" />
                  )}
                </div>
              </div>
              <h2 className="text-base font-extrabold text-[#161715] leading-snug">
                {personalSteps[2].title}
              </h2>
              <p className="text-xs text-[#4A4C47] leading-relaxed">
                <span className="font-bold text-[#0F5C4D]">
                  {isChild ? "نکته مهم: " : "چرا می‌آید؟ "}
                </span>
                {personalSteps[2].fact}
              </p>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  if (isChild || effectiveGender === "female") {
                    setShowDetails(true);
                    setRecTab("style");
                  } else {
                    (onOpenHairAdvisor || onOpenBeardAdvisor)();
                  }
                }}
                className="flex-1 min-h-[36px] px-3 rounded-xl bg-[#EDF4F2] hover:bg-[#DCEBE6] text-[#0F5C4D] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isChild ? "راهنمای والدین" : effectiveGender === "female" ? "مشاهده کامل استایل" : "مدل‌های بیشتر مو"}</span>
              </button>
            </div>
          </article>
        </div>

        {/* Compact Save-Phone + Share Card + Feedback + Telegram Channel Strip */}
        <div className="pt-3 border-t border-[#EFEFEA] grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          {/* Save Result with Phone Number */}
          <form
            onSubmit={handleSavePhoneSubmit}
            className="lg:col-span-6 p-3 rounded-2xl bg-[#F6F5F1] border border-[#E4E0D8] flex flex-col justify-center gap-2"
            noValidate
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#161715] inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#0F5C4D]" />
                <span>ذخیره نتیجه اختصاصی با شماره تلفن</span>
              </span>
              {(phoneStatus === "saved" || phoneStatus === "offline_saved") && (
                <span className="text-[11px] font-bold text-[#0F5C4D] inline-flex items-center gap-1">
                  <Check className="w-3 h-3" />
                  {phoneStatus === "saved" ? "ذخیره شد" : "ذخیره محلی شد"}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="tel"
                inputMode="tel"
                dir="ltr"
                value={phoneInput}
                onChange={(e) => {
                  setPhoneInput(e.target.value);
                  if (phoneError) setPhoneError(null);
                  if (phoneStatus === "saved" || phoneStatus === "offline_saved" || phoneStatus === "error") {
                    setPhoneStatus("idle");
                  }
                }}
                placeholder="09123456789"
                className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-white border border-[#DFDBD2] focus:border-[#0F5C4D] text-xs sm:text-sm text-left outline-none tabular-nums"
              />
              <button
                type="submit"
                disabled={phoneStatus === "saving"}
                className="shrink-0 min-h-[40px] px-4 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {phoneStatus === "saving" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                <span>{phoneStatus === "saved" ? "به‌روزرسانی" : "ذخیره نتیجه"}</span>
              </button>
            </div>
            {phoneError && <div className="text-[11px] text-[#991B1B] font-medium">{phoneError}</div>}
          </form>

          {/* Share, Download PNG, Feedback & Telegram Channel */}
          <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={handleShareCard}
              disabled={sharingCard}
              className="min-h-[48px] px-3 rounded-2xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-xs font-bold flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-60"
            >
              {sharingCard ? <Loader2 className="w-4 h-4 animate-spin" /> : <Share2 className="w-4 h-4" />}
              <span>اشتراک‌گذاری</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadCard}
              disabled={downloadingCard}
              className="min-h-[48px] px-3 rounded-2xl bg-white hover:bg-[#F3F1EC] border border-[#E4E0D8] text-[#161715] text-xs font-bold flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-60"
            >
              {downloadingCard ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4 text-[#0F5C4D]" />}
              <span>دانلود کارت</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFeedbackOpen(true);
                if (feedbackStatus === "sent") setFeedbackStatus("idle");
              }}
              className="min-h-[48px] px-3 rounded-2xl bg-white hover:bg-[#F3F1EC] border border-[#E4E0D8] text-[#161715] text-xs font-bold flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <MessageSquareHeart className="w-4 h-4 text-[#A87F43]" />
              <span>ثبت نظر</span>
            </button>

            <a
              href={TELEGRAM_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                logBehavior({
                  category: "interaction",
                  section: "نتیجه تحلیل",
                  action: "کلیک عضویت در کانال تلگرام",
                  details: TELEGRAM_CHANNEL_HANDLE,
                })
              }
              className="min-h-[48px] px-3 rounded-2xl bg-[#EDF4F2] hover:bg-[#DCEBE6] border border-[#CBE0D9] text-[#0F5C4D] text-xs font-bold flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>کانال تلگرام</span>
            </a>
          </div>
        </div>

        {/* Collapsible Details Toggle (Keeps main screen compact!) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => setShowDetails((v) => !v)}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E3DA] text-[#2D2F2B] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {showDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            <span>
              {showDetails
                ? "بستن جزئیات هندسی و سایر مدل‌ها"
                : "مشاهده جزئیات کامل هندسی، اندازه‌گیری‌ها و سایر مدل‌ها"}
            </span>
          </button>

          <button
            type="button"
            onClick={handleCopyAllSummary}
            className="min-h-[38px] px-3 rounded-xl hover:bg-[#F3F1EC] text-[#555650] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {copiedAllSummary ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#0F5C4D]" />
                <span className="text-[#0F5C4D]">متن خلاصه کپی شد</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>کپی متن خلاصه</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Expandable Deep Details Section (Collapsed by default for zero-scroll main view) */}
      {showDetails && (
        <div className="space-y-6 animate-atelier-in">
          {/* Annotated Portrait + Morphometric Reasoning */}
          <section className="atelier-card rounded-3xl p-5 sm:p-7">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4 space-y-2.5">
                {imageDataUrl ? (
                  <AnnotatedPortrait
                    imageDataUrl={imageDataUrl}
                    keypoints={geometric?.keypoints ?? null}
                    showOverlay={showCalipers}
                  />
                ) : manualRefPhoto ? (
                  <div className="w-full aspect-[3/4] rounded-2xl overflow-hidden bg-[#ECE9E2] border border-[#E4E0D8]">
                    <img
                      src={manualRefPhoto}
                      alt={`پرتره مرجع فرم صورت ${shapeMeta.nameFa}`}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                ) : null}
                {geometric && (
                  <button
                    type="button"
                    onClick={() => setShowCalipers((v) => !v)}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-xl hover:bg-[#F3F1EC] text-xs font-medium text-[#2D2F2B] cursor-pointer"
                  >
                    {showCalipers ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showCalipers ? "مخفی‌سازی خطوط اندازه‌گیری" : "نمایش خطوط اندازه‌گیری"}</span>
                  </button>
                )}
              </div>
              <div className="lg:col-span-8 space-y-4">
                <p className="text-sm sm:text-base text-[#2D2F2B] leading-8">
                  {aiAnalysis?.summary || shapeMeta.summary}
                </p>
                {aiAnalysis?.hairlineObserved && (
                  <div className="pt-3 border-t border-[#EFEFEA] text-xs sm:text-sm text-[#4A4C47]">
                    <span className="font-semibold text-[#141513]">مشاهده خط رویش و پیشانی: </span>
                    <span>{aiAnalysis.hairlineObserved}</span>
                  </div>
                )}
                {aiAnalysis?.keyTraits && aiAnalysis.keyTraits.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#EFEFEA]">
                    {aiAnalysis.keyTraits.map((trait, idx) => (
                      <div key={idx}>
                        <div className="text-xs font-semibold text-[#0F5C4D] mb-0.5">{trait.label}</div>
                        <p className="text-xs sm:text-sm text-[#3F413C] leading-relaxed">{trait.detail}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-3 border-t border-[#EFEFEA] text-xs sm:text-sm text-[#3F413C]">
                    {shapeMeta.keyMarkers.map((marker, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#0F5C4D] shrink-0 mt-0.5" />
                        <span>{marker}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {hasHitManualRetryLimit && (
                  <p className="text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-3">
                    بیش از {formatFaNumber(maxManualRetries)} بار تلاش مجدد انجام شد. فعلاً از تحلیل دقیق هندسی استفاده کنید.
                  </p>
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

        {/* Tab Panel 1: Beard Recommendations (adult male only) */}
        {recTab === "beard" && !hideBeard && (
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
                      <div className="text-xs text-[#575854]">
                        {isChild ? "عینک ایمن و سبک کودک" : frame.usageLabelFa}
                      </div>
                      <h3 className="text-base font-bold text-[#141513]">{frame.nameFa}</h3>
                      <p className="text-sm text-[#3F413C] leading-relaxed">
                        {frame.shapeBenefit[finalShapeId] || frame.description}
                      </p>
                      <div className="text-xs text-[#575854] pt-1">
                        {isChild
                          ? "سایز کودک: عرض عدسی ۴۰ تا ۴۶ میلی‌متر · دسته منعطف و سبک"
                          : frame.lensSizeGuide}
                      </div>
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

              {/* Grooming / Makeup & Necklines (Child-safe copy when age < 14) */}
              <div className="space-y-6">
                {isChild ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-base font-bold text-[#141513]">
                      <ShieldCheck className="w-4 h-4 text-[#0F5C4D]" />
                      <h3>راهنمای ایمنی و راحتی برای والدین</h3>
                    </div>
                    <ul className="space-y-2.5 text-sm text-[#2D2F2B] leading-relaxed">
                      <li className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#0F5C4D] shrink-0 mt-1" />
                        <span>عرض لنز عینک کودک بین ۴۰ تا ۴۶ میلی‌متر و جنس دسته سبک و انعطاف‌پذیر باشد تا پشت گوش فشار نیاورد.</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#0F5C4D] shrink-0 mt-1" />
                        <span>پد بینی نرم و ضدحساسیت مانع از سر خوردن عینک روی صورت هنگام بازی و حرکت می‌شود.</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#0F5C4D] shrink-0 mt-1" />
                        <span>تصویر کودک روی سرور ذخیره نمی‌شود و تمام محاسبات اولیه روی همین دستگاه انجام می‌شود.</span>
                      </li>
                    </ul>
                  </div>
                ) : (
                  <>
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-base font-bold text-[#141513]">
                        <Sparkles className="w-4 h-4 text-[#0F5C4D]" />
                        <h3>
                          {effectiveGender === "female"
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
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </section>
      </div>
      )}

      {/* Share Card Fallback Modal (Telegram, Copy Link, Download PNG) */}
      {shareModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="اشتراک‌گذاری کارت استایل"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShareModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white border border-[#E4E0D8] p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#161715]">
                  اشتراک‌گذاری کارت استایل شما
                </h2>
                <p className="text-xs text-[#555650] mt-1 leading-relaxed">
                  نتیجه شخصی‌سازی‌شده خود را در تلگرام، برای آرایشگر یا عینک‌ساز بفرستید.
                </p>
              </div>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setShareModalOpen(false)}
                className="w-9 h-9 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E3DA] flex items-center justify-center text-[#2D2F2B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F6F5F1] border border-[#ECE9E2] text-xs text-[#3F413C] space-y-1">
              <div className="font-bold text-[#161715]">
                فرم صورت {shapeMeta.nameFa} {userProfile?.name ? `— ${userProfile.name}` : ""}
              </div>
              {personalSteps.map((s) => (
                <div key={s.badge} className="text-[#555650]">
                  • {s.title}
                </div>
              ))}
            </div>

            <div className="space-y-2.5">
              <a
                href={telegramShareHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  logBehavior({
                    category: "interaction",
                    section: "نتیجه تحلیل",
                    action: "اشتراک‌گذاری نتیجه در تلگرام",
                  })
                }
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>ارسال مستقیم در تلگرام</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadCard}
                  disabled={downloadingCard}
                  className="min-h-[44px] px-3 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E3DA] text-[#161715] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#0F5C4D]" />
                  <span>دانلود تصویر PNG</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="min-h-[44px] px-3 rounded-xl border border-[#E4E0D8] bg-white hover:bg-[#F6F5F1] text-[#161715] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedShareLink ? (
                    <>
                      <Check className="w-4 h-4 text-[#0F5C4D]" />
                      <span className="text-[#0F5C4D]">کپی شد</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>کپی متن و لینک</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <a
              href={TELEGRAM_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#EDF4F2] border border-[#CBE0D9] text-xs text-[#0F5C4D] font-bold hover:bg-[#DCEBE6] transition-colors"
            >
              <span>عضویت در کانال تلگرام رخ‌سنج ({TELEGRAM_CHANNEL_HANDLE})</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}

      {/* Quick Feedback Modal */}
      {feedbackOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="ثبت نظر و بازخورد"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setFeedbackOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white border border-[#E4E0D8] p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#161715]">
                  پیشنهادها چطور بود؟
                </h2>
                <p className="text-xs text-[#555650] mt-1">
                  نظر شما به دقیق‌تر شدن تحلیل رخ‌سنج کمک می‌کند.
                </p>
              </div>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setFeedbackOpen(false)}
                className="w-9 h-9 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E3DA] flex items-center justify-center text-[#2D2F2B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {feedbackStatus === "sent" ? (
              <div className="p-4 rounded-2xl bg-[#EDF4F2] border border-[#CBE0D9] text-sm text-[#0F5C4D] space-y-3 text-center">
                <div className="font-bold">سپاسگزاریم! بازخورد شما با موفقیت ثبت شد.</div>
                <a
                  href={TELEGRAM_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F5C4D] text-white text-xs font-bold"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>دنبال کردن کانال تلگرام ({TELEGRAM_CHANNEL_HANDLE})</span>
                </a>
              </div>
            ) : (
              <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      aria-label={`امتیاز ${star} از ۵`}
                      onClick={() => setFeedbackRating(star)}
                      className="p-1.5 cursor-pointer transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= feedbackRating
                            ? "fill-[#A87F43] text-[#A87F43]"
                            : "text-[#D4D0C7]"
                        }`}
                      />
                    </button>
                  ))}
                </div>

                <textarea
                  rows={3}
                  required
                  value={feedbackMessage}
                  onChange={(e) => setFeedbackMessage(e.target.value)}
                  placeholder="پیشنهاد، نظر یا تجربه خودتان را کوتاه بنویسید..."
                  className="w-full p-3.5 rounded-2xl bg-[#FBFBF9] border border-[#DFDBD2] focus:border-[#0F5C4D] text-sm text-[#161715] outline-none resize-none"
                />

                {feedbackStatus === "error" && (
                  <div className="text-xs text-[#991B1B] font-medium">
                    ارسال بازخورد موقتاً ناموفق بود. لطفاً چند لحظه بعد دوباره تلاش کنید.
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <a
                    href={TELEGRAM_CHANNEL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-[#0F5C4D] hover:underline inline-flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>کانال {TELEGRAM_CHANNEL_HANDLE}</span>
                  </a>
                  <button
                    type="submit"
                    disabled={feedbackStatus === "sending" || feedbackMessage.trim().length < 2}
                    className="min-h-[42px] px-5 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {feedbackStatus === "sending" && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>ارسال نظر</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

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
