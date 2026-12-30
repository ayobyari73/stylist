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
import { getFramesForFaceShape, WOMEN_ACCENT_GUIDE } from "../data/glassesStyles";
import { getHairstylesForFaceShape, recommendBangsForContext } from "../data/hairStyles";
import { FACE_SHAPES, formatFaNumber } from "../data/faceShapes";
import { getGeometricStylingFallback } from "../data/geometricStyling";
import {
  downloadPersonalStyleCard,
  generateStyleCardBlob,
  StyleCardStepItem,
} from "../lib/styleCardGenerator";
import { isValidPhoneNumber, normalizePhoneNumber } from "../lib/storage";
import {
  buildEffectiveStylistContext,
  HAIR_TEXTURE_LABELS,
  HAIR_TEXTURE_OPTIONS,
  resolveGlassesWithEnsembleHarmony,
  scoreBeardForContext,
  scoreGlassesForContext,
  scoreHairstyleForContext,
} from "../lib/stylistEngine";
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
import { ResponsiveMedia } from "./ResponsiveMedia";
import { StyleSearchChip } from "./StyleSearchChip";
import { GlassesTryOnModal } from "./GlassesTryOnModal";
import { AiPortraitModal } from "./AiPortraitModal";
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
  onUserProfileChange?: (profile: UserProfile) => void;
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
  onUserProfileChange,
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
  const [alternativesOpen, setAlternativesOpen] = useState<"glasses" | "beard" | "hair" | "style" | null>(null);

  // Save result with phone number
  const [phoneInput, setPhoneInput] = useState<string>(userProfile?.phone ?? "");
  const [phoneStatus, setPhoneStatus] = useState<"idle" | "saving" | "saved" | "offline_saved" | "error">(() =>
    userProfile?.phone ? "saved" : "idle"
  );
  const [phoneError, setPhoneError] = useState<string | null>(null);

  // Quick feedback modal / state
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [portraitModalOpen, setPortraitModalOpen] = useState(false);
  const [aiElapsedSec, setAiElapsedSec] = useState(0);

  useEffect(() => {
    if (!isAnalyzingAi) {
      setAiElapsedSec(0);
      return;
    }
    const started = Date.now();
    const timer = window.setInterval(() => {
      setAiElapsedSec(Math.floor((Date.now() - started) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isAnalyzingAi]);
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
            <ResponsiveMedia
              group="banner"
              itemKey="atelier_still_life"
              fallbackSrc="/images/atelier-still-life.jpg"
              alt="فریم عینک، کولیس برنجی و شانه اصلاح روی سنگ آهک گرم"
              pictureClassName="block w-full h-full"
              imgClassName="w-full h-full object-cover"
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
              <div className="p-2.5 rounded-xl bg-[#F6F5F1] font-medium">تست مجازی ۲۹ فریم عینک</div>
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
  const fallbackFrames = getFramesForFaceShape(finalShapeId, effectiveCatalogPref);
  const fallbackHairstyles = getHairstylesForFaceShape(finalShapeId, effectiveCatalogPref, isChild);
  const stylistCtx = buildEffectiveStylistContext(
    finalShapeId,
    metrics,
    userProfile,
    aiAnalysis?.structuredTraits ?? null
  );
  const rankedHairResults = fallbackHairstyles.recommended
    .map((h) => scoreHairstyleForContext(h, stylistCtx))
    .sort((a, b) => b.score - a.score);
  const topHairScored = rankedHairResults[0] ?? null;

  const rankedBeardResults = !hideBeard
    ? fallbackBeards.recommended
        .map((b) => scoreBeardForContext(b, stylistCtx))
        .sort((a, b) => b.score - a.score)
    : [];
  const topBeardScored = rankedBeardResults[0] ?? null;

  const rawRankedGlasses = fallbackFrames.recommended
    .map((f) => scoreGlassesForContext(f, stylistCtx))
    .sort((a, b) => b.score - a.score);
  const glassesHarmony = !isChild
    ? resolveGlassesWithEnsembleHarmony(rawRankedGlasses, topBeardScored, topHairScored)
    : { top: rawRankedGlasses[0] ?? null, noteFa: undefined };
  const topGlassesScored = glassesHarmony.top;
  const rankedGlassesResults = topGlassesScored
    ? [topGlassesScored, ...rawRankedGlasses.filter((g) => g.item.key !== topGlassesScored.item.key)]
    : rawRankedGlasses;

  const topBangs = effectiveGender === "female" && !isChild
    ? recommendBangsForContext(stylistCtx.hairTexture, stylistCtx.foreheadHeight, stylistCtx.eyeSize)[0] ?? null
    : null;
  const womenAccent = WOMEN_ACCENT_GUIDE[finalShapeId];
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

  const topFrameObj = topGlassesScored?.item ?? fallbackFrames.recommended[0] ?? null;
  const aiTopFrame = aiGlassesGuide?.recommendedFrames?.[0] ?? null;
  const topFrameKey: GlassesFrameKey = topFrameObj?.key ?? aiTopFrame?.frameKey ?? "rectangular";
  const topFrameName = isChild
    ? `${(topFrameObj?.nameFa ?? "فریم گرد انعطاف‌پذیر").replace(/\s*\([^)]*\)\s*/g, "").trim()} (سایز کودک)`
    : topFrameObj?.nameFa ?? aiTopFrame?.name ?? "فریم مستطیلی";
  const topFrameShort = topFrameName.replace(/\s*\([^)]*\)\s*/g, "").trim();
  const topFrameFact = isChild
    ? "سایز ایمن و انعطاف‌پذیر TR90 با شیشه پلی‌کربنات ضدضربه و پد بینی نرم تا در بازی و مدرسه سر نخورد."
    : topGlassesScored?.tailoredActionFa ||
      aiTopFrame?.whyItWorks ||
      topFrameObj?.description ||
      "با ایجاد تعادل بین عرض گونه‌ها و خط فک، فرم صورت را متناسب‌تر نشان می‌دهد.";
  const topFrameTip = isChild
    ? "عرض لنز ۴۰ تا ۴۶ میلی‌متر · دسته منعطف و سبک"
    : topGlassesScored?.templeCodeRange
      ? `کد دسته: ${topGlassesScored.templeCodeRange}`
      : topFrameObj?.lensSizeGuide ?? undefined;

  const topBeardItem = topBeardScored?.item ?? fallbackBeards.recommended[0] ?? null;
  const topBeardName = hideBeard ? undefined : topBeardItem?.nameFa ?? undefined;
  const topBeardShort = topBeardName?.replace(/\s*\([^)]*\)\s*/g, "").trim() ?? "ریش مرتب";
  const topBeardFact =
    topBeardScored?.tailoredActionFa ||
    topBeardItem?.description ||
    "با تنظیم حجم ریش در ناحیه چانه و فک، زاویه طبیعی صورت متوازن‌تر می‌شود.";

  const topHairItem = topHairScored?.item ?? fallbackHairstyles.recommended[0] ?? null;
  const topHairName = topHairItem?.nameFa ?? (isChild ? "کوتاه کلاسیک راحت" : "مدل موی متعادل");
  const topHairShort = topHairName.replace(/\s*\([^)]*\)\s*/g, "").trim();
  const topHairFact = isChild
    ? `${topHairItem?.actionFa ?? "راحت، خنک و مناسب مدرسه و بازی."}${stylistCtx.hasGlasses ? " چون عینک می‌زند، چتری باید بالاتر از لبه فریم باشد." : ""}`
    : topHairScored?.tailoredActionFa ||
      topHairItem?.description ||
      "تنظیم حجم بالا و کناره‌های مو باعث تعادل بصری بین پیشانی و خط فک می‌شود.";

  const updateProfileTrait = (patch: Partial<UserProfile>) => {
    if (!onUserProfileChange) return;
    const base: UserProfile = userProfile ?? {
      name: "کاربر",
      age: 26,
      gender: effectiveGender === "female" ? "female" : "male",
    };
    onUserProfileChange({ ...base, ...patch });
  };

  const femaleAccentTitle = "ابرو، گوشواره و یقه";
  const femaleAccentFact = womenAccent.tipFa;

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
  const femaleRefPhotos: Partial<Record<FaceShapeId, string>> = {
    oval: "/images/shape-oval.jpg",
    round: "/images/shape-round.jpg",
    heart: "/images/shape-heart.jpg",
    diamond: "/images/shape-diamond.jpg",
  };
  const maleRefPhotos: Partial<Record<FaceShapeId, string>> = {
    square: "/images/shape-square.jpg",
    oblong: "/images/shape-oblong.jpg",
  };
  const manualRefPhoto = isChild
    ? null
    : effectiveGender === "female"
      ? (femaleRefPhotos[finalShapeId] ?? null)
      : (maleRefPhotos[finalShapeId] ?? null);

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
      `خلاصه استایل شخصی رخ‌سنج${userProfile?.name && userProfile.name !== "کاربر" ? ` برای ${userProfile.name}` : ""} — فرم صورت ${shapeMeta.nameFa}`,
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
              </div>

              <h1 className="text-xl sm:text-2xl font-extrabold text-[#141513] tracking-tight leading-snug">
                {userProfile?.name && userProfile.name !== "کاربر"
                  ? `پیشنهاد اختصاصی ${userProfile.name}: `
                  : "پیشنهاد اختصاصی شما: "}
                فرم صورت {shapeMeta.nameFa}
              </h1>

              <p className="text-xs sm:text-sm text-[#575854] leading-snug">
                {metrics
                  ? `نسبت طول به عرض ${formatFaNumber(metrics.lengthToWidthRatio, 2)} و زاویه فک ${formatFaNumber(metrics.jawAngleDeg, 0)}°`
                  : shapeMeta.shortTag}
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

        {/* Clear Stepped AI Progress Banner (visible during 10-23s Gemini analysis) */}
        {(isDetectingGeometry || isAnalyzingAi) && (
          <div
            role="status"
            aria-live="polite"
            className="p-3.5 sm:p-4 rounded-2xl bg-[#EDF4F2] border border-[#CBE0D9] space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="font-extrabold text-[#0F5C4D] inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>
                  {isDetectingGeometry
                    ? "مرحله ۱ از ۲: در حال اندازه‌گیری هندسی چهره..."
                    : "مرحله ۲ از ۲: در حال تحلیل عمیق با هوش مصنوعی..."}
                </span>
              </div>
              {isAnalyzingAi && (
                <span className="font-mono tabular-nums text-[11px] font-bold text-[#0F5C4D] bg-white px-2 py-0.5 rounded-full border border-[#CBE0D9]">
                  {formatFaNumber(aiElapsedSec)} ثانیه
                </span>
              )}
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/80 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0F5C4D] transition-all duration-700"
                style={{
                  width: isDetectingGeometry
                    ? "32%"
                    : `${Math.min(92, 48 + aiElapsedSec * 3)}%`,
                }}
              />
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#3E4F4A]">
              <span className="inline-flex items-center gap-1 font-semibold">
                <Check className={`w-3.5 h-3.5 ${isDetectingGeometry ? "text-[#9AA8A3]" : "text-[#0F5C4D]"}`} />
                <span>{isDetectingGeometry ? "محاسبه نقاط چهره" : "تحلیل هندسی ۴۷۸ نقطه انجام شد"}</span>
              </span>
              <span>
                {isAnalyzingAi
                  ? "لطفاً چند ثانیه صبر کنید (معمولاً ۱۰ تا ۲۰ ثانیه)؛ پیشنهادهای نهایی الان دقیق‌تر می‌شوند."
                  : "بلافاصله پس از اندازه‌گیری، بررسی هوشمند آغاز می‌شود."}
              </span>
            </div>
          </div>
        )}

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

        {/* Golden Rule + Natural Strength Hook (Phase 0+1) */}
        {!isChild && (
          <div className="px-4 py-3 rounded-2xl bg-[#EDF4F2] border border-[#CBE0D9] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-0.5 text-xs leading-relaxed">
              <div className="text-[#0F5C4D] font-extrabold">
                قانون طلایی صورت تو: <span className="text-[#161715] font-bold">{stylistCtx.goldenRuleFa}</span>
              </div>
              <div className="text-[#3E4F4A]">
                <span className="font-bold text-[#0F5C4D]">نقطه قوت طبیعی: </span>
                {stylistCtx.naturalStrengthFa}
              </div>
            </div>
            {stylistCtx.hairTexture && (
              <span className="self-start sm:self-center px-2.5 py-1 rounded-full bg-white border border-[#CBE0D9] text-[11px] font-bold text-[#0F5C4D] whitespace-nowrap shrink-0">
                جنس مو: {HAIR_TEXTURE_LABELS[stylistCtx.hairTexture]}
              </span>
            )}
          </div>
        )}

        {/* Mobile swipe affordance hint */}
        <div className="md:hidden flex items-center justify-between text-[11px] text-[#75766F] px-0.5">
          <span>برای دیدن هر ۳ پیشنهاد به چپ بکشید</span>
          <span className="font-semibold text-[#0F5C4D]">۳ انتخاب اختصاصی</span>
        </div>

        {/* EXACT 3 BOLD HERO SHOWCASE CARDS (Desktop 3-col · Mobile horizontal snap carousel) */}
        <div className="flex overflow-x-auto snap-x snap-mandatory gap-3.5 pb-2 -mx-4 px-4 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible no-scrollbar">
          {/* Card 1: Eyewear */}
          <article className="w-[84vw] max-w-[320px] shrink-0 snap-center md:w-auto md:max-w-none rounded-2xl bg-[#FFFFFF] border border-[#E4E0D8] overflow-hidden flex flex-col justify-between hover:border-[#0F5C4D]/45 transition-colors shadow-xs">
            <div>
              <div className="relative h-36 bg-[#F2EFE9] flex items-center justify-center p-4">
                <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-[#0F5C4D] text-white text-[10px] font-bold">
                  انتخاب اول شما
                </span>
                <span className="absolute bottom-2.5 left-3 text-[10px] font-semibold text-[#75766F]">
                  {isChild ? "۰۱ · عینک کودک" : "۰۱ · عینک"}
                </span>
                <div className="w-40 h-20 sm:w-44 sm:h-24 flex items-center justify-center overflow-hidden">
                  <ResponsiveMedia
                    group="glasses"
                    itemKey={topFrameKey}
                    alt={personalSteps[0].title}
                    imgClassName="w-full h-full object-contain"
                    fallback={<GlassesDiagram frameKey={topFrameKey} active className="w-40 h-20 sm:w-44 sm:h-24" />}
                  />
                </div>
              </div>
              <div className="p-4 space-y-2">
                <h2 className="text-base sm:text-lg font-extrabold text-[#161715] leading-snug">
                  {personalSteps[0].title}
                </h2>
                {topGlassesScored && (
                  <div className="pt-0.5">
                    <StyleSearchChip
                      term={topGlassesScored.item.englishName}
                      query={`${topGlassesScored.item.englishName} eyeglasses`}
                    />
                  </div>
                )}
                <p className="text-xs sm:text-[13px] text-[#4A4C47] leading-relaxed">
                  <span className="font-bold text-[#0F5C4D]">چرا می‌آید؟ </span>
                  {personalSteps[0].fact}
                </p>
                {topGlassesScored && (
                  <div className="pt-1.5 border-t border-[#F0EDE6] space-y-1 text-[11px] text-[#4A4C47]">
                    <div className="flex flex-wrap items-center gap-x-1">
                      <span className="font-bold text-[#161715]">کد داخل دسته: </span>
                      <span dir="ltr" className="font-mono font-bold text-[#0F5C4D]">{topGlassesScored.templeCodeRange}</span>
                    </div>
                    {!isChild && (
                      <div>
                        <span className="font-bold text-[#161715]">پل بینی: </span>
                        {topGlassesScored.bridgeTipFa}
                      </div>
                    )}
                    {glassesHarmony.noteFa && (
                      <div className="text-[#8B632B] font-semibold">{glassesHarmony.noteFa}</div>
                    )}
                    {!isChild && topGlassesScored.item.vibeSeenAsFa && (
                      <div className="text-[#0F5C4D] font-semibold pt-0.5">{topGlassesScored.item.vibeSeenAsFa}</div>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="px-4 pb-4 flex items-center gap-2">
              {canTryOn && (
                <button
                  type="button"
                  onClick={() => setTryOnFrameKey(topFrameKey)}
                  className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>تست روی عکس</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setAlternativesOpen("glasses")}
                className={`${canTryOn ? "" : "flex-1"} min-h-[40px] px-3 rounded-xl bg-[#EDF4F2] hover:bg-[#DCEBE6] text-[#0F5C4D] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap`}
              >
                <span>دیدن ۲ جایگزین</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>

          {/* Card 2: Beard (adult male) OR Hair (female / child) */}
          <article className="w-[84vw] max-w-[320px] shrink-0 snap-center md:w-auto md:max-w-none rounded-2xl bg-[#FFFFFF] border border-[#E4E0D8] overflow-hidden flex flex-col justify-between hover:border-[#0F5C4D]/45 transition-colors shadow-xs">
            <div>
              <div className="relative h-36 bg-[#F2EFE9] flex items-center justify-center p-3">
                <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-[#0F5C4D] text-white text-[10px] font-bold">
                  انتخاب اول شما
                </span>
                <span className="absolute bottom-2.5 left-3 text-[10px] font-semibold text-[#75766F]">
                  {!hideBeard ? "۰۲ · مدل ریش" : "۰۲ · مدل مو"}
                </span>
                {!hideBeard && topBeardItem ? (
                  <div className="w-24 h-28 flex items-center justify-center overflow-hidden rounded-xl">
                    <ResponsiveMedia
                      group="beard"
                      itemKey={topBeardItem.key}
                      alt={topBeardItem.nameFa}
                      imgClassName="w-full h-full object-cover rounded-xl"
                      fallback={<BeardDiagram styleKey={topBeardItem.key} active className="w-24 h-28" />}
                    />
                  </div>
                ) : topHairItem ? (
                  <div className="w-24 h-28 flex items-center justify-center overflow-hidden rounded-xl">
                    <ResponsiveMedia
                      group="hair"
                      itemKey={topHairItem.key}
                      alt={topHairItem.nameFa}
                      imgClassName="w-full h-full object-cover rounded-xl"
                      fallback={<HairDiagram styleKey={topHairItem.key} active className="w-24 h-28" />}
                    />
                  </div>
                ) : (
                  <Scissors className="w-12 h-12 text-[#0F5C4D]" />
                )}
              </div>
              <div className="p-4 space-y-2">
                <h2 className="text-base sm:text-lg font-extrabold text-[#161715] leading-snug">
                  {personalSteps[1].title}
                </h2>
                {!hideBeard && topBeardScored ? (
                  <div className="pt-0.5">
                    <StyleSearchChip
                      term={topBeardScored.item.englishName}
                      query={`${topBeardScored.item.englishName} beard`}
                    />
                  </div>
                ) : topHairItem ? (
                  <div className="pt-0.5">
                    <StyleSearchChip
                      term={topHairItem.englishName}
                      query={`${topHairItem.englishName} haircut`}
                    />
                  </div>
                ) : null}
                <p className="text-xs sm:text-[13px] text-[#4A4C47] leading-relaxed">
                  <span className="font-bold text-[#0F5C4D]">چرا می‌آید؟ </span>
                  {personalSteps[1].fact}
                </p>
                {!hideBeard && topBeardScored ? (
                  <div className="pt-1.5 border-t border-[#F0EDE6] space-y-1 text-[11px] text-[#4A4C47]">
                    <div><span className="font-bold text-[#161715]">گونه / چانه: </span>{topBeardScored.item.cheeksMm} / {topBeardScored.item.chinMm}</div>
                    <div><span className="font-bold text-[#161715]">زمان رسیدن: </span>{topBeardScored.item.growthTimeFa}</div>
                    {topBeardScored.mustacheTipFa && (
                      <div><span className="font-bold text-[#161715]">سبیل: </span>{topBeardScored.mustacheTipFa}</div>
                    )}
                    <div className="text-[#0F5C4D] font-semibold pt-0.5">{topBeardScored.item.vibeSeenAsFa}</div>
                  </div>
                ) : topHairItem ? (
                  <div className="pt-1.5 border-t border-[#F0EDE6] space-y-1 text-[11px] text-[#4A4C47]">
                    {topHairItem.actionBrief?.lengthRangeOrAnchorFa && (
                      <div><span className="font-bold text-[#161715]">قد دقیق: </span>{topHairItem.actionBrief.lengthRangeOrAnchorFa}</div>
                    )}
                    {topBangs && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span><span className="font-bold text-[#161715]">چتری مکمل: </span>{topBangs.nameFa}</span>
                        <StyleSearchChip
                          term={topBangs.englishName}
                          query={`${topBangs.englishName} haircut`}
                        />
                      </div>
                    )}
                    {topHairItem.vibeSeenAsFa && (
                      <div className="text-[#0F5C4D] font-semibold pt-0.5">{topHairItem.vibeSeenAsFa}</div>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
            <div className="px-4 pb-4">
              <button
                type="button"
                onClick={() => setAlternativesOpen(!hideBeard ? "beard" : "hair")}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#EDF4F2] hover:bg-[#DCEBE6] text-[#0F5C4D] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>دیدن ۲ جایگزین</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>

          {/* Card 3: Hair (adult male) OR Brows/Neckline (female) OR Comfort/Privacy (child) */}
          <article className="w-[84vw] max-w-[320px] shrink-0 snap-center md:w-auto md:max-w-none rounded-2xl bg-[#FFFFFF] border border-[#E4E0D8] overflow-hidden flex flex-col justify-between hover:border-[#0F5C4D]/45 transition-colors shadow-xs">
            <div>
              <div className="relative h-36 bg-[#F2EFE9] flex items-center justify-center p-3">
                <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-[#A87F43] text-white text-[10px] font-bold">
                  {isChild ? "ایمنی کودک" : "انتخاب اول شما"}
                </span>
                <span className="absolute bottom-2.5 left-3 text-[10px] font-semibold text-[#75766F]">
                  {isChild ? "۰۳ · راحتی" : effectiveGender === "female" ? "۰۳ · یقه و ابرو" : "۰۳ · مدل مو"}
                </span>
                {isChild ? (
                  <div className="w-20 h-20 rounded-3xl bg-white border border-[#E4E0D8] shadow-xs flex items-center justify-center">
                    <ShieldCheck className="w-10 h-10 text-[#0F5C4D]" />
                  </div>
                ) : effectiveGender === "female" ? (
                  <div className="w-20 h-20 rounded-3xl bg-white border border-[#E4E0D8] shadow-xs flex items-center justify-center">
                    <Shirt className="w-10 h-10 text-[#0F5C4D]" />
                  </div>
                ) : topHairItem ? (
                  <div className="w-24 h-28 flex items-center justify-center overflow-hidden rounded-xl">
                    <ResponsiveMedia
                      group="hair"
                      itemKey={topHairItem.key}
                      alt={topHairItem.nameFa}
                      imgClassName="w-full h-full object-cover rounded-xl"
                      fallback={<HairDiagram styleKey={topHairItem.key} active className="w-24 h-28" />}
                    />
                  </div>
                ) : (
                  <Sparkles className="w-12 h-12 text-[#0F5C4D]" />
                )}
              </div>
              <div className="p-4 space-y-2">
                <h2 className="text-base sm:text-lg font-extrabold text-[#161715] leading-snug">
                  {personalSteps[2].title}
                </h2>
                {!hideBeard && topHairScored && (
                  <div className="pt-0.5">
                    <StyleSearchChip
                      term={topHairScored.item.englishName}
                      query={`${topHairScored.item.englishName} haircut`}
                    />
                  </div>
                )}
                <p className="text-xs sm:text-[13px] text-[#4A4C47] leading-relaxed">
                  <span className="font-bold text-[#0F5C4D]">
                    {isChild ? "نکته مهم: " : "چرا می‌آید؟ "}
                  </span>
                  {personalSteps[2].fact}
                </p>
                {effectiveGender === "female" && !isChild && (
                  <div className="pt-1.5 border-t border-[#F0EDE6] space-y-1 text-[11px] text-[#4A4C47]">
                    <div><span className="font-bold text-[#161715]">ابرو: </span>{womenAccent.browFa}</div>
                    <div><span className="font-bold text-[#161715]">گوشواره: </span>{womenAccent.earringsFa}</div>
                    <div><span className="font-bold text-[#161715]">یقه لباس: </span>{womenAccent.necklineFa}</div>
                    {stylistCtx.hijabStyle === "full_frame" && (
                      <div className="text-[#0F5C4D] font-semibold">تمرکز استایل روی قاب جلو و گوشواره سبک برای شال/روسری.</div>
                    )}
                  </div>
                )}
                {!hideBeard && topHairScored?.item.actionBrief && (
                  <div className="pt-1.5 border-t border-[#F0EDE6] space-y-1 text-[11px] text-[#4A4C47]">
                    {topHairScored.item.actionBrief.lengthRangeOrAnchorFa && (
                      <div>
                        <span className="font-bold text-[#161715]">بالا/جلو: </span>
                        {topHairScored.item.actionBrief.lengthRangeOrAnchorFa}
                      </div>
                    )}
                    {topHairScored.item.actionBrief.sideFadeOrGuardFa && (
                      <div>
                        <span className="font-bold text-[#161715]">کنار/پشت: </span>
                        {topHairScored.item.actionBrief.sideFadeOrGuardFa}
                      </div>
                    )}
                    {topHairScored.item.vibeSeenAsFa && (
                      <div className="text-[#0F5C4D] font-semibold pt-0.5">
                        {topHairScored.item.vibeSeenAsFa}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="px-4 pb-4">
              <button
                type="button"
                onClick={() => setAlternativesOpen(isChild || effectiveGender === "female" ? "style" : "hair")}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#EDF4F2] hover:bg-[#DCEBE6] text-[#0F5C4D] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>{isChild ? "مشاهده نکات والدین" : "دیدن ۲ جایگزین"}</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>
        </div>

        {/* Progressive Profiling Chips: live re-score across ALL 3 branches */}
        {onUserProfileChange && (
          <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E4E0D8] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-extrabold text-[#161715]">
                {isChild
                  ? "تنظیم سریع برای راحتی کودک:"
                  : "دقیق‌ترش کن (تغییر آنی همه کارت‌ها):"}
              </span>
              {!isChild && (
                <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums font-bold text-[#0F5C4D]">
                  {topGlassesScored && <span>عینک {formatFaNumber(topGlassesScored.score)}٪</span>}
                  {!hideBeard && topBeardScored && <span>· ریش {formatFaNumber(topBeardScored.score)}٪</span>}
                  {topHairScored && <span>· مو {formatFaNumber(topHairScored.score)}٪</span>}
                </div>
              )}
            </div>

            {isChild ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateProfileTrait({
                      wearsRxGlasses: stylistCtx.hasGlasses ? "no" : "light_rx",
                    })
                  }
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                    stylistCtx.hasGlasses
                      ? "bg-[#0F5C4D] text-white"
                      : "bg-white border border-[#DFDBD2] text-[#2D2F2B]"
                  }`}
                >
                  کودک عینک می‌زند
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                {HAIR_TEXTURE_OPTIONS.map((opt) => {
                  const active = stylistCtx.hairTexture === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateProfileTrait({ hairTexture: opt.id })}
                      className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                        active ? "bg-[#0F5C4D] text-white" : "bg-white border border-[#DFDBD2] text-[#2D2F2B] hover:border-[#0F5C4D]"
                      }`}
                    >
                      {opt.shortLabelFa}
                    </button>
                  );
                })}
                <span className="w-px h-4 bg-[#DFDBD2] mx-0.5 hidden sm:inline-block" aria-hidden="true" />
                {([
                  { id: "short", label: "پیشانی کوتاه" },
                  { id: "balanced", label: "پیشانی معمولی" },
                  { id: "tall", label: "پیشانی بلند" },
                ] as const).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => updateProfileTrait({ foreheadHeight: f.id })}
                    className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                      stylistCtx.foreheadHeight === f.id ? "bg-[#A87F43] text-white" : "bg-white border border-[#DFDBD2] text-[#2D2F2B]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
                {([
                  { id: "thin", label: "ابروی نازک" },
                  { id: "medium", label: "ابروی متوسط" },
                  { id: "thick", label: "ابروی پهن" },
                ] as const).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => updateProfileTrait({ browWidth: b.id })}
                    className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                      stylistCtx.browWidth === b.id ? "bg-[#161715] text-white" : "bg-white border border-[#DFDBD2] text-[#2D2F2B]"
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
                {!hideBeard && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        updateProfileTrait({
                          beardPattern: stylistCtx.beardPattern === "patchy_cheeks" ? "full_even" : "patchy_cheeks",
                        })
                      }
                      className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                        stylistCtx.beardPattern === "patchy_cheeks" ? "bg-[#2D2F2B] text-white" : "bg-white border border-[#DFDBD2] text-[#2D2F2B]"
                      }`}
                    >
                      گونه کم‌پشت
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateProfileTrait({
                          templeRecession: stylistCtx.templeRecession === "none" ? "mild" : "none",
                        })
                      }
                      className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                        stylistCtx.templeRecession !== "none" ? "bg-[#2D2F2B] text-white" : "bg-white border border-[#DFDBD2] text-[#2D2F2B]"
                      }`}
                    >
                      شقیقه عقب‌رفته
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateProfileTrait({
                          cowlickFront: stylistCtx.cowlickFront === "flat" ? "upward_swirl" : "flat",
                        })
                      }
                      className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                        stylistCtx.cowlickFront === "upward_swirl" ? "bg-[#2D2F2B] text-white" : "bg-white border border-[#DFDBD2] text-[#2D2F2B]"
                      }`}
                    >
                      پاکوت جلو
                    </button>
                  </>
                )}
                {effectiveGender === "female" && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        updateProfileTrait({
                          neckLength: stylistCtx.neckLength === "short" ? "medium" : "short",
                        })
                      }
                      className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                        stylistCtx.neckLength === "short" ? "bg-[#2D2F2B] text-white" : "bg-white border border-[#DFDBD2] text-[#2D2F2B]"
                      }`}
                    >
                      گردن کوتاه
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateProfileTrait({
                          hijabStyle: stylistCtx.hijabStyle === "full_frame" ? "none" : "full_frame",
                        })
                      }
                      className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                        stylistCtx.hijabStyle === "full_frame" ? "bg-[#2D2F2B] text-white" : "bg-white border border-[#DFDBD2] text-[#2D2F2B]"
                      }`}
                    >
                      شال / روسری
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() =>
                    updateProfileTrait({
                      wearsRxGlasses: stylistCtx.wearsRxGlasses === "high_rx" ? "no" : "high_rx",
                    })
                  }
                  className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                    stylistCtx.wearsRxGlasses === "high_rx" ? "bg-[#991B1B] text-white" : "bg-white border border-[#DFDBD2] text-[#2D2F2B]"
                  }`}
                >
                  شماره عینک بالا
                </button>
              </div>
            )}
          </div>
        )}

        {/* ROW 1 (Primary Retention): Save Phone + Share Card + Download PNG */}
        <div className="pt-4 border-t border-[#EFEFEA] grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          <form
            onSubmit={handleSavePhoneSubmit}
            className="lg:col-span-7 flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 rounded-2xl bg-[#F6F5F1] border border-[#E4E0D8]"
            noValidate
          >
            <div className="flex items-center gap-2 px-1.5 shrink-0">
              <Phone className="w-4 h-4 text-[#0F5C4D] shrink-0" />
              <span className="text-xs font-bold text-[#161715] whitespace-nowrap">
                ذخیره با شماره
              </span>
            </div>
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
              className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-white border border-[#DFDBD2] focus:border-[#0F5C4D] text-sm text-left outline-none tabular-nums"
            />
            <button
              type="submit"
              disabled={phoneStatus === "saving"}
              className="shrink-0 min-h-[40px] px-4 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {phoneStatus === "saving" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : phoneStatus === "saved" || phoneStatus === "offline_saved" ? (
                <Check className="w-3.5 h-3.5" />
              ) : null}
              <span>
                {phoneStatus === "saved"
                  ? "ذخیره شد"
                  : phoneStatus === "offline_saved"
                    ? "ذخیره محلی شد"
                    : "ذخیره نتیجه"}
              </span>
            </button>
          </form>

          <div className="lg:col-span-5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleShareCard}
              disabled={sharingCard}
              className="min-h-[48px] px-4 rounded-2xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {sharingCard ? <Loader2 className="w-4 h-4 animate-spin" /> : <Share2 className="w-4 h-4" />}
              <span>اشتراک‌گذاری کارت</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadCard}
              disabled={downloadingCard}
              className="min-h-[48px] px-4 rounded-2xl bg-white hover:bg-[#F3F1EC] border border-[#E4E0D8] text-[#161715] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {downloadingCard ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4 text-[#0F5C4D]" />}
              <span>دانلود PNG</span>
            </button>
          </div>
        </div>
        {phoneError && <div className="text-xs text-[#991B1B] font-medium -mt-2 px-1">{phoneError}</div>}

        {/* ROW 2 (Quiet Secondary): AI Portrait · Feedback · Telegram Channel · Copy Summary · Geometric Details */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPortraitModalOpen(true)}
              className="min-h-[36px] px-3 rounded-xl bg-[#EDF4F2] hover:bg-[#DCEBE6] text-[#0F5C4D] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>پرتره استودیویی AI</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFeedbackOpen(true);
                if (feedbackStatus === "sent") setFeedbackStatus("idle");
              }}
              className="min-h-[36px] px-3 rounded-xl hover:bg-[#F3F1EC] text-[#555650] hover:text-[#161715] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <MessageSquareHeart className="w-3.5 h-3.5 text-[#A87F43]" />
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
              className="min-h-[36px] px-3 rounded-xl hover:bg-[#EDF4F2] text-[#0F5C4D] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>کانال تلگرام ({TELEGRAM_CHANNEL_HANDLE})</span>
            </a>
            <button
              type="button"
              onClick={handleCopyAllSummary}
              className="min-h-[36px] px-3 rounded-xl hover:bg-[#F3F1EC] text-[#555650] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedAllSummary ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#0F5C4D]" />
                  <span className="text-[#0F5C4D]">کپی شد</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>کپی خلاصه</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowDetails((v) => !v)}
            className="min-h-[36px] px-3 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E3DA] text-[#2D2F2B] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{showDetails ? "بستن تحلیل هندسی" : "چرا این فرم تشخیص داده شد؟"}</span>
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
        <section className={`${rankedScores.length > 0 ? "lg:col-span-7" : "lg:col-span-12"} atelier-card rounded-3xl p-5 sm:p-7`}>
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

        {/* 7-Shape Similarity Ranking (Only rendered when camera/AI scores exist) */}
        {rankedScores.length > 0 && (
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
        )}
      </div>

      {/* Concise Practical Notes (Zero duplicate 18-card catalog inside report!) */}
      <section className="atelier-card rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#141513]">
              یادداشت کوتاه برای {isChild ? "والدین و عینک‌ساز" : "آرایشگر و عینک‌ساز"}
            </h2>
            <p className="text-xs text-[#6B6D67] mt-0.5">
              کپی مستقیم نکات فنی بدون شلوغی اضافه
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!hideBeard && aiBeardGuide?.barberSummary && (
              <button
                type="button"
                onClick={() => handleCopyBarberNote(aiBeardGuide.barberSummary)}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E3DA] text-xs font-semibold text-[#161715] inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedBarber ? <Check className="w-3.5 h-3.5 text-[#0F5C4D]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedBarber ? "یادداشت آرایشگر کپی شد" : "کپی برای آرایشگر"}</span>
              </button>
            )}
            {aiGlassesGuide?.opticianSummary && (
              <button
                type="button"
                onClick={() => handleCopyOpticianNote(aiGlassesGuide.opticianSummary)}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E3DA] text-xs font-semibold text-[#161715] inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedOptician ? <Check className="w-3.5 h-3.5 text-[#0F5C4D]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedOptician ? "یادداشت عینک‌ساز کپی شد" : "کپی برای عینک‌ساز"}</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm text-[#3F413C]">
          <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#ECE9E2] space-y-1.5">
            <div className="font-bold text-[#161715]">نکته فریم عینک</div>
            <p className="leading-relaxed">
              {isChild
                ? "عرض لنز ۴۰ تا ۴۶ میلی‌متر، لولاهای انعطاف‌پذیر و پد بینی نرم تا در حرکت و بازی روی صورت سر نخورد."
                : aiGlassesGuide?.opticianSummary || topFrameTip || "هم‌عرض با گونه‌ها و متعادل‌کننده خط فک."}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#ECE9E2] space-y-1.5">
            <div className="font-bold text-[#161715]">
              {isChild ? "حریم خصوصی کودک" : "مدل‌هایی که کمتر پیشنهاد می‌شوند"}
            </div>
            <p className="leading-relaxed">
              {isChild
                ? "تصویر کودک روی سرور ذخیره نمی‌شود و هیچ پیشنهاد آرایش یا ریشی نمایش داده نمی‌شود."
                : resolvedStyling.hairstylesAvoid[0] || "مدل‌هایی که توازن طبیعی عرض پیشانی و فک را بر هم می‌زنند."}
            </p>
          </div>
        </div>

        <div className="pt-3 border-t border-[#EFEFEA] flex flex-wrap items-center justify-between gap-2 text-xs text-[#75766F]">
          <span>فقط برای بررسی مرجع:</span>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={onOpenGlassesAdvisor} className="font-semibold text-[#0F5C4D] hover:underline cursor-pointer">
              آرشیو عینک
            </button>
            {!hideBeard && (
              <button type="button" onClick={onOpenBeardAdvisor} className="font-semibold text-[#0F5C4D] hover:underline cursor-pointer">
                آرشیو ریش
              </button>
            )}
            <button type="button" onClick={onOpenHairAdvisor || onOpenGlassesAdvisor} className="font-semibold text-[#0F5C4D] hover:underline cursor-pointer">
              آرشیو مو
            </button>
          </div>
        </div>
      </section>
      </div>
      )}

      {/* Curated In-Page "2 Alternatives" Sheet (Never dumps user into an 18-item catalog!) */}
      {alternativesOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="۲ جایگزین منتخب"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setAlternativesOpen(null)}
        >
          <div
            className="w-full sm:max-w-lg max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white border border-[#E4E0D8] p-5 sm:p-6 pb-safe space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold text-[#0F5C4D] mb-0.5">
                  مخصوص فرم صورت {shapeMeta.nameFa}
                </div>
                <h2 className="text-lg font-extrabold text-[#161715]">
                  {alternativesOpen === "glasses"
                    ? "۲ جایگزین دیگر عینک"
                    : alternativesOpen === "beard"
                      ? "۲ جایگزین دیگر مدل ریش"
                      : alternativesOpen === "hair"
                        ? "۲ جایگزین دیگر مدل مو"
                        : isChild
                          ? "نکات ایمنی و راحتی برای والدین"
                          : "۲ پیشنهاد دیگر یقه و اکسسوری"}
                </h2>
              </div>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setAlternativesOpen(null)}
                className="w-9 h-9 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E3DA] flex items-center justify-center text-[#2D2F2B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {alternativesOpen === "glasses" && (
              <div className="space-y-3">
                {rankedGlassesResults.slice(1, 3).map((res) => (
                  <article key={res.item.key} className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#ECE9E2] flex items-start gap-4">
                    <div className="w-24 h-14 rounded-xl bg-white border border-[#E4E0D8] flex items-center justify-center shrink-0 p-1.5 overflow-hidden">
                      <ResponsiveMedia
                        group="glasses"
                        itemKey={res.item.key}
                        alt={res.item.nameFa}
                        imgClassName="w-full h-full object-contain"
                        fallback={<GlassesDiagram frameKey={res.item.key} active className="w-20 h-11" />}
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-[#A87F43]">{res.matchLabelFa}</span>
                        <span className="font-mono font-bold text-[#0F5C4D]">{formatFaNumber(res.score)}٪</span>
                      </div>
                      <h3 className="text-sm font-extrabold text-[#161715]">{res.item.nameFa}</h3>
                      <StyleSearchChip
                        term={res.item.englishName}
                        query={`${res.item.englishName} eyeglasses`}
                      />
                      <p className="text-xs text-[#4A4C47] leading-relaxed">{res.tailoredActionFa}</p>
                      <div className="text-[11px] font-mono text-[#0F5C4D]" dir="ltr">{res.templeCodeRange}</div>
                      {!isChild && <div className="text-[11px] text-[#0F5C4D] font-semibold">{res.item.vibeSeenAsFa}</div>}
                      {canTryOn && (
                        <button
                          type="button"
                          onClick={() => {
                            setAlternativesOpen(null);
                            setTryOnFrameKey(res.item.key);
                          }}
                          className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#0F5C4D] hover:underline cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>تست روی عکس</span>
                        </button>
                      )}
                    </div>
                  </article>
                ))}
                {!isChild && topGlassesScored && (
                  <div className="p-3 rounded-xl bg-[#EDF4F2] border border-[#CBE0D9] text-xs text-[#161715] space-y-1">
                    <div className="font-bold text-[#0F5C4D]">تست ۱۰ ثانیه‌ای جلوی آینه مغازه:</div>
                    <ul className="list-disc pr-4 space-y-0.5 text-[#3E4F4A]">
                      {topGlassesScored.mirrorChecksFa.map((m) => <li key={m}>{m}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {alternativesOpen === "beard" && !hideBeard && (
              <div className="space-y-3">
                {rankedBeardResults.slice(1, 3).map((res) => (
                  <article key={res.item.key} className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#ECE9E2] flex items-start gap-4">
                    <div className="w-20 h-24 rounded-xl bg-white border border-[#E4E0D8] flex items-center justify-center shrink-0 p-1 overflow-hidden">
                      <ResponsiveMedia
                        group="beard"
                        itemKey={res.item.key}
                        alt={res.item.nameFa}
                        imgClassName="w-full h-full object-cover rounded-lg"
                        fallback={<BeardDiagram styleKey={res.item.key} active className="w-16 h-20" />}
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-[#A87F43]">{res.matchLabelFa}</span>
                        <span className="font-mono font-bold text-[#0F5C4D]">{formatFaNumber(res.score)}٪</span>
                      </div>
                      <h3 className="text-sm font-extrabold text-[#161715]">{res.item.nameFa}</h3>
                      <StyleSearchChip
                        term={res.item.englishName}
                        query={`${res.item.englishName} beard`}
                      />
                      <p className="text-xs text-[#4A4C47] leading-relaxed">{res.tailoredActionFa}</p>
                      <div className="text-[11px] text-[#991B1B]"><strong>چی نزن: </strong>{res.tailoredDontDoFa}</div>
                      <div className="text-[11px] font-semibold text-[#0F5C4D]">{res.item.vibeSeenAsFa}</div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {alternativesOpen === "hair" && (
              <div className="space-y-3">
                {rankedHairResults.slice(1, 3).map((res) => (
                  <article key={res.item.key} className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#ECE9E2] flex items-start gap-4">
                    <div className="w-20 h-24 rounded-xl bg-white border border-[#E4E0D8] flex items-center justify-center shrink-0 p-1 overflow-hidden">
                      <ResponsiveMedia
                        group="hair"
                        itemKey={res.item.key}
                        alt={res.item.nameFa}
                        imgClassName="w-full h-full object-cover rounded-lg"
                        fallback={<HairDiagram styleKey={res.item.key} active className="w-16 h-20" />}
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-[#A87F43]">{res.matchLabelFa}</span>
                        <span className="font-mono tabular-nums font-bold text-[#0F5C4D]">
                          {formatFaNumber(res.score)}٪
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-[#161715]">{res.item.nameFa}</h3>
                      <StyleSearchChip
                        term={res.item.englishName}
                        query={`${res.item.englishName} haircut`}
                      />
                      <p className="text-xs text-[#4A4C47] leading-relaxed">
                        {res.tailoredActionFa}
                      </p>
                      {res.item.actionBrief?.dontDoFa && (
                        <p className="text-[11px] text-[#991B1B]">
                          <strong>چی نزن: </strong>{res.item.actionBrief.dontDoFa}
                        </p>
                      )}
                      {res.item.vibeSeenAsFa && (
                        <p className="text-[11px] font-semibold text-[#0F5C4D]">
                          {res.item.vibeSeenAsFa}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}

            {alternativesOpen === "style" && (
              <div className="space-y-3">
                {isChild ? (
                  <ul className="space-y-2.5 text-sm text-[#2D2F2B] leading-relaxed">
                    <li className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#FAF9F6] border border-[#ECE9E2]">
                      <Check className="w-4 h-4 text-[#0F5C4D] shrink-0 mt-1" />
                      <span>عرض لنز عینک کودک بین ۴۰ تا ۴۶ میلی‌متر و دسته سبک و منعطف باشد.</span>
                    </li>
                    <li className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#FAF9F6] border border-[#ECE9E2]">
                      <Check className="w-4 h-4 text-[#0F5C4D] shrink-0 mt-1" />
                      <span>پد بینی نرم و ضدحساسیت از سر خوردن فریم هنگام بازی جلوگیری می‌کند.</span>
                    </li>
                    <li className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#FAF9F6] border border-[#ECE9E2]">
                      <Check className="w-4 h-4 text-[#0F5C4D] shrink-0 mt-1" />
                      <span>تصویر کودک روی سرور ذخیره نمی‌شود و محاسبات روی دستگاه انجام می‌شود.</span>
                    </li>
                  </ul>
                ) : (
                  <div className="space-y-2.5 text-xs sm:text-sm text-[#2D2F2B]">
                    {resolvedStyling.groomingOrMakeup.slice(1, 2).map((item, i) => (
                      <div key={i} className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#ECE9E2] space-y-1">
                        <div className="text-[11px] font-bold text-[#A87F43]">پیشنهاد ابرو / گوشواره</div>
                        <p className="leading-relaxed">{item}</p>
                      </div>
                    ))}
                    {resolvedStyling.necklines.slice(0, 1).map((item, i) => (
                      <div key={i} className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#ECE9E2] space-y-1">
                        <div className="text-[11px] font-bold text-[#A87F43]">مدل یقه لباس مناسب</div>
                        <p className="leading-relaxed">{item}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setAlternativesOpen(null)}
              className="w-full min-h-[44px] rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-xs font-bold cursor-pointer"
            >
              بازگشت به ۳ انتخاب اصلی
            </button>
          </div>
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
                فرم صورت {shapeMeta.nameFa} {userProfile?.name && userProfile.name !== "کاربر" ? `— ${userProfile.name}` : ""}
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
                <div className="font-bold">
                  سپاسگزاریم! نظر شما در پنل مدیریت ثبت شد.
                </div>
                <p className="text-xs text-[#3E4F4A] leading-relaxed">
                  اگر می‌خواهید پیامتان مستقیم در تلگرام برای {TELEGRAM_CHANNEL_HANDLE} هم ارسال شود، روی دکمه زیر بزنید:
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
                  <a
                    href={`${TELEGRAM_CHANNEL_URL}?text=${encodeURIComponent(
                      `بازخورد رخ‌سنج (${feedbackRating}/5 - فرم ${shapeMeta.nameFa}):\n${feedbackMessage.trim()}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-xs font-bold transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>ارسال در تلگرام به {TELEGRAM_CHANNEL_HANDLE}</span>
                  </a>
                </div>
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
                    ارسال بازخورد موقتاً ناموفق بود. لطفاً چند لحظه بعد دوباره تلاش کنید یا مستقیم به {TELEGRAM_CHANNEL_HANDLE} پیام بدهید.
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <a
                    href={`${TELEGRAM_CHANNEL_URL}${
                      feedbackMessage.trim()
                        ? `?text=${encodeURIComponent(
                            `بازخورد رخ‌سنج (${feedbackRating}/5):\n${feedbackMessage.trim()}`
                          )}`
                        : ""
                    }`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-[#0F5C4D] hover:underline inline-flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>ارسال مستقیم به {TELEGRAM_CHANNEL_HANDLE}</span>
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

      {/* AI Studio Portrait Preview & Prompt Copy Modal */}
      <AiPortraitModal
        open={portraitModalOpen}
        onClose={() => setPortraitModalOpen(false)}
        userImageDataUrl={imageDataUrl}
        gender={effectiveGender}
        isChild={isChild}
        hairOptions={rankedHairResults.slice(0, 8).map((r) => ({
          key: r.item.key,
          labelFa: r.item.nameFa,
          score: r.score,
        }))}
        bangsOptions={
          effectiveGender === "female" && !isChild
            ? recommendBangsForContext(
                stylistCtx.hairTexture,
                stylistCtx.foreheadHeight,
                stylistCtx.eyeSize
              ).map((b) => ({ key: b.id, labelFa: b.nameFa }))
            : []
        }
        glassesOptions={rankedGlassesResults.slice(0, 8).map((r) => ({
          key: r.item.key,
          labelFa: r.item.nameFa,
          score: r.score,
        }))}
        beardOptions={
          !hideBeard
            ? [
                ...rankedBeardResults.slice(0, 8).map((r) => ({
                  key: r.item.key,
                  labelFa: r.item.nameFa,
                  score: r.score,
                })),
                ...(rankedBeardResults.slice(0, 8).some((r) => r.item.key === "clean_shaven")
                  ? []
                  : [{ key: "clean_shaven", labelFa: "تراشیده کامل (شش‌تیغ)" }]),
              ]
            : []
        }
      />
    </div>
  );
}
