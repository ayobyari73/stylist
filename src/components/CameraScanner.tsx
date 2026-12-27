import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  FlipHorizontal2,
  ImagePlus,
  Loader2,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  AlertCircle,
  Eye,
  EyeOff,
  User,
} from "lucide-react";
import {
  FaceShapeId,
  GeometricAssessment,
  NormalizedPoint,
  PoseAlignmentStatus,
  StylePreference,
  UserGender,
  UserProfile,
  isChildUser,
} from "../types/face";
import {
  analyzeFaceGeometry,
  averageLandmarks,
  estimateLightingScore,
  evaluatePoseAlignment,
  extractKeypoints,
  MIN_FACE_DISTANCE_RATIO,
} from "../lib/faceGeometry";
import { getImageFaceLandmarker, getVideoFaceLandmarker, prefetchFaceLandmarker } from "../lib/faceLandmarkerService";
import { formatFaNumber } from "../data/faceShapes";
import { logBehavior } from "../lib/behaviorLogger";
import { renderOptimizedJpeg } from "../lib/imageOptimizer";
import { normalizeDigits } from "../lib/storage";
import { QuickShapeModal } from "./QuickShapeModal";

export interface CapturedFacePayload {
  capturedImageDataUrl: string;
  thumbnailDataUrl: string;
  imageBase64: string;
  mimeType: "image/jpeg";
  geometric: GeometricAssessment | null;
  /** Optional background geometric detection promise for instant optimistic gallery transitions */
  geometricPromise?: Promise<GeometricAssessment | null>;
}

interface CameraScannerProps {
  stylePreference: StylePreference;
  onStylePreferenceChange: (pref: StylePreference) => void;
  userProfile?: UserProfile | null;
  onUserProfileChange?: (profile: UserProfile) => void;
  onCaptureComplete: (payload: CapturedFacePayload) => void;
  onQuickShapeSelect?: (shapeId: FaceShapeId, style: StylePreference) => void;
  isAnalyzingExternal: boolean;
  onNavigate?: (path: string) => void;
}

const INITIAL_ALIGNMENT: PoseAlignmentStatus = {
  faceDetected: false,
  isStraightYaw: false,
  isLevelRoll: false,
  isLevelPitch: false,
  isGoodDistance: false,
  isCentered: false,
  isGoodLighting: true,
  allReady: false,
  yawDeg: 0,
  rollDeg: 0,
  pitchDeg: 0,
  faceWidthRatio: 0,
  lightingScore: 80,
  primaryHint: "برای شروع تشخیص دقیق، دوربین را روشن کنید یا یک عکس تمام‌رخ انتخاب کنید",
};

const AUTO_CAPTURE_HOLD_MS = 900;

const EDITORIAL_GUIDES = [
  {
    href: "/glasses-guide",
    title: "راهنمای عینک",
    subtitle: "۱۸ فریم استاندارد + تست مجازی",
    image: "/images/glasses-hero.jpg",
    alt: "مجموعه فریم‌های عینک طبی و آفتابی دست‌ساز روی سنگ تراورتن",
  },
  {
    href: "/beard-styles",
    title: "مدل‌های ریش",
    subtitle: "۱۸ الگو با دستورالعمل آرایشگر",
    image: "/images/beard-hero.jpg",
    alt: "پرتره مدل ریش کوتاه مربعی مرتب در نور استودیو",
  },
  {
    href: "/hairstyles",
    title: "مدل‌های مو",
    subtitle: "۱۸ مدل مردانه، زنانه و عمومی",
    image: "/images/hair-hero.jpg",
    alt: "پرتره مدل موی لایه‌ای مرتب با بافت طبیعی",
  },
  {
    href: "/face-shapes",
    title: "اطلس ۷ فرم صورت",
    subtitle: "مقایسه تصویری و تناسبات هندسی",
    image: "/images/atlas-hero.jpg",
    alt: "پرگار هندسی برنجی و دفتر طراحی در استودیوی استایل",
  },
] as const;

export function CameraScanner({
  stylePreference,
  onStylePreferenceChange,
  userProfile = null,
  onUserProfileChange,
  onCaptureComplete,
  onQuickShapeSelect,
  isAnalyzingExternal,
  onNavigate,
}: CameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const landmarkBufferRef = useRef<NormalizedPoint[][]>([]);
  const lastPoseRef = useRef({ yawDeg: 0, rollDeg: 0, pitchDeg: 0, lightingScore: 80 });
  const readySinceRef = useRef<number | null>(null);
  const lastUiSyncRef = useRef<number>(0);
  const lastLightingTickRef = useRef<number>(0);
  const lightingScoreRef = useRef<number>(80);
  const lastVideoTimeRef = useRef<number>(-1);
  const isCapturingRef = useRef<boolean>(false);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [modelState, setModelState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [autoCapture, setAutoCapture] = useState(true);
  const [showCalipers, setShowCalipers] = useState(true);
  const [alignment, setAlignment] = useState<PoseAlignmentStatus>(INITIAL_ALIGNMENT);
  const [holdProgress, setHoldProgress] = useState(0);
  const [liveRatios, setLiveRatios] = useState<{
    lengthToWidth: number;
    foreheadToCheek: number;
    jawToCheek: number;
    jawAngle: number;
  } | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [quickModalOpen, setQuickModalOpen] = useState(false);

  // Guided 3-step onboarding: 1) how to scan, 2) name/age/gender, 3) scan/upload
  const [onboardingStep, setOnboardingStep] = useState<1 | 2 | 3>(() =>
    userProfile ? 3 : 1
  );
  const [draftName, setDraftName] = useState<string>(userProfile?.name ?? "");
  const [draftAge, setDraftAge] = useState<string>(
    userProfile?.age ? String(userProfile.age) : ""
  );
  const [draftGender, setDraftGender] = useState<UserGender | null>(
    userProfile?.gender ??
      (stylePreference === "male" || stylePreference === "female" ? stylePreference : null)
  );
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileHighlight, setProfileHighlight] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setDraftName((prev) => prev || userProfile.name);
      setDraftAge((prev) => prev || String(userProfile.age));
      setDraftGender((prev) => prev ?? userProfile.gender);
    }
  }, [userProfile]);

  const parsedDraftAge = Number(normalizeDigits(draftAge).trim());
  const isDraftChild = Number.isFinite(parsedDraftAge) && parsedDraftAge >= 2 && parsedDraftAge < 14;
  const activeProfileIsChild = isChildUser(userProfile);

  const handleGoToStep2 = useCallback(() => {
    setOnboardingStep(2);
    setProfileError(null);
    globalThis.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 60);
  }, []);

  const handleSubmitProfile = useCallback(
    (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      const cleanName = draftName.trim();
      const ageNum = Number(normalizeDigits(draftAge).trim());
      if (cleanName.length < 2) {
        setProfileError("لطفاً نام خود را وارد کنید (حداقل ۲ حرف).");
        nameInputRef.current?.focus();
        return;
      }
      if (!Number.isFinite(ageNum) || ageNum < 2 || ageNum > 110) {
        setProfileError("لطفاً سن معتبر بین ۲ تا ۱۱۰ سال وارد کنید.");
        return;
      }
      if (draftGender !== "male" && draftGender !== "female") {
        setProfileError("لطفاً جنسیت را انتخاب کنید تا پیشنهادها دقیقاً برای شما فیلتر شوند.");
        return;
      }
      setProfileError(null);
      setProfileHighlight(false);
      const nextProfile: UserProfile = {
        name: cleanName,
        age: Math.round(ageNum),
        gender: draftGender,
        ...(userProfile?.phone ? { phone: userProfile.phone } : {}),
      };
      onUserProfileChange?.(nextProfile);
      onStylePreferenceChange(draftGender);
      prefetchFaceLandmarker();
      logBehavior({
        category: "interaction",
        section: "اسکن دوربین",
        action: "ثبت مشخصات پیش از اسکن",
        details: `${nextProfile.age < 14 ? "کودک" : draftGender === "female" ? "خانم" : "آقا"} · ${nextProfile.age} سال`,
      });
      setOnboardingStep(3);
    },
    [draftAge, draftGender, draftName, onStylePreferenceChange, onUserProfileChange, userProfile?.phone]
  );

  const requireProfileOrRun = useCallback(
    (action: () => void) => {
      if (onUserProfileChange && !userProfile) {
        setOnboardingStep(2);
        setProfileError("برای فیلتر دقیق پیشنهادها، اول نام، سن و جنسیت خود را وارد کنید.");
        setProfileHighlight(true);
        globalThis.setTimeout(() => {
          nameInputRef.current?.focus();
          setProfileHighlight(false);
        }, 900);
        return;
      }
      action();
    },
    [onUserProfileChange, userProfile]
  );

  const autoCaptureRef = useRef(autoCapture);
  const showCalipersRef = useRef(showCalipers);
  const facingModeRef = useRef(facingMode);

  // Quietly warm up MediaPipe WASM & model during browser idle time for faster first scan
  useEffect(() => {
    prefetchFaceLandmarker();
  }, []);

  useEffect(() => {
    autoCaptureRef.current = autoCapture;
  }, [autoCapture]);

  useEffect(() => {
    showCalipersRef.current = showCalipers;
  }, [showCalipers]);

  useEffect(() => {
    facingModeRef.current = facingMode;
  }, [facingMode]);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    landmarkBufferRef.current = [];
    readySinceRef.current = null;
    setHoldProgress(0);
    setCameraActive(false);
    setAlignment(INITIAL_ALIGNMENT);
    setLiveRatios(null);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const captureFromVideo = useCallback(
    (source: "auto" | "manual" = "manual") => {
      const video = videoRef.current;
      if (!video || video.videoWidth === 0 || video.videoHeight === 0 || isCapturingRef.current) {
        return;
      }
      isCapturingRef.current = true;
      logBehavior({
        category: "camera",
        section: "اسکن دوربین",
        action: source === "auto" ? "ثبت خودکار چهره پس از تراز" : "ثبت دستی تصویر چهره",
        details: `دوربین ${facingModeRef.current === "user" ? "جلو" : "عقب"} · ابعاد ${video.videoWidth}×${video.videoHeight}`,
      });

    try {
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const isFront = facingModeRef.current === "user";

      // Compute multi-frame averaged geometric assessment before stopping camera
      const buffered = landmarkBufferRef.current;
      let geometric: GeometricAssessment | null = null;
      if (buffered.length > 0) {
        const avg = averageLandmarks(buffered);
        // Mirror x-coordinates if we mirror the captured selfie canvas so overlay lines match
        const finalLandmarks = isFront
          ? avg.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z }))
          : avg;
        geometric = analyzeFaceGeometry(
          finalLandmarks,
          vw,
          vh,
          lastPoseRef.current,
          buffered.length
        );
      }

      // Render crisp portrait JPEG (max 800px, adaptive compression for fast reliable upload)
      const optimized = renderOptimizedJpeg(video, vw, vh, {
        maxDimension: 800,
        initialQuality: 0.8,
        mirrorX: isFront,
      });
      const thumb = renderOptimizedJpeg(video, vw, vh, {
        maxDimension: 260,
        initialQuality: 0.72,
        mirrorX: isFront,
      });

      stopCamera();
      onCaptureComplete({
        capturedImageDataUrl: optimized.dataUrl,
        thumbnailDataUrl: thumb.dataUrl,
        imageBase64: optimized.base64,
        mimeType: "image/jpeg",
        geometric,
      });
    } finally {
      isCapturingRef.current = false;
    }
  }, [onCaptureComplete, stopCamera]);

  const drawOverlay = useCallback(
    (
      canvas: HTMLCanvasElement,
      video: HTMLVideoElement,
      landmarks: NormalizedPoint[] | null,
      poseStatus: PoseAlignmentStatus,
      progress: number
    ) => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      const cw = rect.width;
      const ch = rect.height;
      ctx.clearRect(0, 0, cw, ch);

      // Compute object-cover coordinate mapping between video frame and canvas box
      const vw = video.videoWidth || 1;
      const vh = video.videoHeight || 1;
      const scale = Math.max(cw / vw, ch / vh);
      const renderedW = vw * scale;
      const renderedH = vh * scale;
      const offsetX = (cw - renderedW) / 2;
      const offsetY = (ch - renderedH) / 2;
      const isFront = facingModeRef.current === "user";

      const mapPoint = (pt: NormalizedPoint) => {
        const nx = isFront ? 1 - pt.x : pt.x;
        return {
          x: offsetX + nx * renderedW,
          y: offsetY + pt.y * renderedH,
        };
      };

      // 1. Subtle oval positioning guide calibrated for ~70 cm arm's-length selfie distance
      const cx = cw / 2;
      const cy = ch * 0.46;
      const rx = Math.min(cw * 0.22, ch * 0.17);
      const ry = rx * 1.32;

      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = poseStatus.allReady
        ? "rgba(16, 185, 129, 0.92)"
        : poseStatus.faceDetected
          ? "rgba(255, 255, 255, 0.55)"
          : "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = poseStatus.allReady ? 2.5 : 1.5;
      if (!poseStatus.allReady) {
        ctx.setLineDash([6, 6]);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Progress arc around guide during auto-capture hold
      if (progress > 0 && progress <= 1) {
        ctx.beginPath();
        ctx.ellipse(
          cx,
          cy,
          rx + 5,
          ry + 5,
          0,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * progress
        );
        ctx.strokeStyle = "#10B981";
        ctx.lineWidth = 3.5;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      // 2. Live anthropometric caliper overlay on detected face
      if (landmarks && landmarks.length >= 468 && showCalipersRef.current) {
        const kp = extractKeypoints(landmarks);

        // Soft face contour outline
        ctx.beginPath();
        kp.contour.forEach((pt, idx) => {
          const p = mapPoint(pt);
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.38)";
        ctx.lineWidth = 1.25;
        ctx.stroke();

        // Vertical axis (estimated hairline to chin)
        const pHair = mapPoint(kp.hairlineEst);
        const pChin = mapPoint(kp.chinBottom);
        ctx.beginPath();
        ctx.moveTo(pHair.x, pHair.y);
        ctx.lineTo(pChin.x, pChin.y);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        const drawCaliper = (
          a: NormalizedPoint,
          b: NormalizedPoint,
          color: string,
          widthPx = 1.8
        ) => {
          const pa = mapPoint(a);
          const pb = mapPoint(b);
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.strokeStyle = color;
          ctx.lineWidth = widthPx;
          ctx.stroke();

          for (const pt of [pa, pb]) {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
            ctx.strokeStyle = "#0E0F11";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        };

        // Forehead, Cheekbone (primary accent), Jawline calipers
        drawCaliper(kp.foreheadLeft, kp.foreheadRight, "rgba(255, 255, 255, 0.88)", 1.5);
        drawCaliper(kp.cheekLeft, kp.cheekRight, "#34D399", 2.1);
        drawCaliper(kp.jawLeft, kp.jawRight, "rgba(251, 191, 36, 0.92)", 1.7);

        // Top & bottom anchor nodes
        for (const pt of [pHair, pChin]) {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
          ctx.fillStyle = "#FFFFFF";
          ctx.fill();
        }
      }

      ctx.restore();
    },
    []
  );

  const startCamera = useCallback(
    async (requestedFacing: "user" | "environment" = facingMode) => {
      stopCamera();
      setCameraError(null);
      setModelState("loading");

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          "مرورگر شما دسترسی به دوربین را پشتیبانی نمی‌کند. می‌توانید از گزینه انتخاب عکس از گالری استفاده کنید."
        );
        setModelState("error");
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: requestedFacing },
            width: { ideal: 1080 },
            height: { ideal: 1440 },
          },
          audio: false,
        });

        streamRef.current = stream;
        setCameraActive(true);

        // Wait a frame for <video> to attach
        await new Promise((r) => setTimeout(r, 40));
        const video = videoRef.current;
        if (!video) return;

        video.srcObject = stream;
        await video.play();

        logBehavior({
          category: "camera",
          section: "اسکن دوربین",
          action: `روشن شدن دوربین (${requestedFacing === "user" ? "سلفی" : "عقب"})`,
          details: `رزولوشن استریم: ${video.videoWidth}×${video.videoHeight}`,
        });

        const landmarker = await getVideoFaceLandmarker();
        setModelState("ready");

        const sampleCanvas = sampleCanvasRef.current || document.createElement("canvas");
        sampleCanvasRef.current = sampleCanvas;

        const loop = () => {
          const v = videoRef.current;
          const overlay = overlayCanvasRef.current;
          if (!v || !streamRef.current) return;

          if (v.readyState >= 2 && v.videoWidth > 0 && v.currentTime !== lastVideoTimeRef.current) {
            lastVideoTimeRef.current = v.currentTime;
            const now = performance.now();

            // Refresh lighting estimate every 400ms
            if (now - lastLightingTickRef.current > 400) {
              lightingScoreRef.current = estimateLightingScore(v, sampleCanvas);
              lastLightingTickRef.current = now;
            }

            let detectedLandmarks: NormalizedPoint[] | null = null;
            let matrixData: Float32Array | number[] | null = null;

            try {
              const result = landmarker.detectForVideo(v, now);
              if (result.faceLandmarks && result.faceLandmarks.length > 0) {
                detectedLandmarks = result.faceLandmarks[0];
              }
              if (
                result.facialTransformationMatrixes &&
                result.facialTransformationMatrixes.length > 0
              ) {
                matrixData = result.facialTransformationMatrixes[0].data;
              }
            } catch {
              // Ignore single-frame detection errors
            }

            const status = evaluatePoseAlignment(
              detectedLandmarks,
              v.videoWidth,
              v.videoHeight,
              lightingScoreRef.current,
              matrixData
            );

            lastPoseRef.current = {
              yawDeg: status.yawDeg,
              rollDeg: status.rollDeg,
              pitchDeg: status.pitchDeg,
              lightingScore: status.lightingScore,
            };

            if (detectedLandmarks) {
              const buf = landmarkBufferRef.current;
              buf.push(detectedLandmarks);
              if (buf.length > 10) buf.shift();
            } else {
              landmarkBufferRef.current = [];
            }

            let progress = 0;
            if (status.allReady && autoCaptureRef.current) {
              if (readySinceRef.current === null) {
                readySinceRef.current = now;
              }
              progress = Math.min(1, (now - readySinceRef.current) / AUTO_CAPTURE_HOLD_MS);
              if (progress >= 1 && !isCapturingRef.current) {
                captureFromVideo("auto");
                return;
              }
            } else {
              readySinceRef.current = null;
            }

            if (overlay) {
              drawOverlay(overlay, v, detectedLandmarks, status, progress);
            }

            // Throttle React state updates to ~10 Hz for smooth mobile performance
            if (now - lastUiSyncRef.current > 110) {
              lastUiSyncRef.current = now;
              setAlignment(status);
              setHoldProgress(progress);

              if (detectedLandmarks) {
                const liveGeom = analyzeFaceGeometry(
                  detectedLandmarks,
                  v.videoWidth,
                  v.videoHeight,
                  lastPoseRef.current,
                  1
                );
                setLiveRatios({
                  lengthToWidth: liveGeom.metrics.lengthToWidthRatio,
                  foreheadToCheek: liveGeom.metrics.foreheadToCheekRatio,
                  jawToCheek: liveGeom.metrics.jawToCheekRatio,
                  jawAngle: liveGeom.metrics.jawAngleDeg,
                });
              } else {
                setLiveRatios(null);
              }
            }
          }

          rafRef.current = requestAnimationFrame(loop);
        };

        rafRef.current = requestAnimationFrame(loop);
      } catch (err: unknown) {
        stopCamera();
        const name = err instanceof Error ? err.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setCameraError(
            "اجازه دسترسی به دوربین داده نشد. می‌توانید از تنظیمات مرورگر دوربین را مجاز کنید یا از گالری عکس انتخاب کنید."
          );
        } else if (name === "NotFoundError") {
          setCameraError(
            "دوربینی روی این دستگاه پیدا نشد. می‌توانید یک عکس تمام‌رخ از گالری انتخاب کنید."
          );
        } else {
          setCameraError(
            "خطا در راه‌اندازی دوربین یا مدل ردیابی چهره. لطفاً دوباره تلاش کنید یا یک عکس آپلود کنید."
          );
        }
        setModelState("error");
      }
    },
    [captureFromVideo, drawOverlay, facingMode, stopCamera]
  );

  const handleToggleCameraFacing = () => {
    const next = facingMode === "user" ? "environment" : "user";
    setFacingMode(next);
    if (cameraActive) {
      startCamera(next);
    }
  };

  const processImageFile = useCallback(
    async (file: File, source: "gallery" | "drop" | "paste" = "gallery") => {
      if (!file.type.startsWith("image/")) {
        setCameraError("لطفاً یک فایل تصویری معتبر (JPG، PNG یا WebP) انتخاب کنید.");
        return;
      }

      setUploadingPhoto(true);
      setCameraError(null);
      stopCamera();

      logBehavior({
        category: "camera",
        section: "اسکن دوربین",
        action:
          source === "drop"
            ? "رها کردن تصویر (Drag & Drop)"
            : source === "paste"
              ? "چسباندن تصویر از کلیپ‌بورد (Paste)"
              : "انتخاب تصویر از گالری",
        details: `${file.name || "clipboard-image"} (${Math.round(file.size / 1024)} KB)`,
      });

      try {
        const objectUrl = URL.createObjectURL(file);
        const img = new Image();
        img.decoding = "async";

        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error("تصویر انتخاب‌شده قابل خواندن نیست."));
          img.src = objectUrl;
        });

        const iw = img.naturalWidth;
        const ih = img.naturalHeight;

        const optimized = renderOptimizedJpeg(img, iw, ih, {
          maxDimension: 800,
          initialQuality: 0.8,
        });
        const outW = optimized.width;
        const outH = optimized.height;

        const canvas = document.createElement("canvas");
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("خطا در پردازش تصویر.");
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, outW, outH);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, outW, outH);

        const thumb = renderOptimizedJpeg(img, iw, ih, {
          maxDimension: 260,
          initialQuality: 0.72,
        });

        URL.revokeObjectURL(objectUrl);

        // Kick off on-device 478-point landmark detection asynchronously so the user
        // transitions to /report immediately instead of waiting for WASM download/init.
        const geometricPromise: Promise<GeometricAssessment | null> = (async () => {
          try {
            const landmarker = await getImageFaceLandmarker();
            const result = landmarker.detect(canvas);
            if (result.faceLandmarks && result.faceLandmarks.length > 0) {
              const lm = result.faceLandmarks[0];
              const mat = result.facialTransformationMatrixes?.[0]?.data ?? null;
              const sampleCanvas = sampleCanvasRef.current || document.createElement("canvas");
              sampleCanvasRef.current = sampleCanvas;
              const lightScore = estimateLightingScore(canvas, sampleCanvas);
              const status = evaluatePoseAlignment(lm, outW, outH, lightScore, mat);
              return analyzeFaceGeometry(
                lm,
                outW,
                outH,
                {
                  yawDeg: status.yawDeg,
                  rollDeg: status.rollDeg,
                  pitchDeg: status.pitchDeg,
                  lightingScore: status.lightingScore,
                },
                1
              );
            }
          } catch {
            // Proceed cleanly with AI visual analysis even if on-device landmarking fails
          }
          return null;
        })();

        onCaptureComplete({
          capturedImageDataUrl: optimized.dataUrl,
          thumbnailDataUrl: thumb.dataUrl,
          imageBase64: optimized.base64,
          mimeType: "image/jpeg",
          geometric: null,
          geometricPromise,
        });
      } catch (err: unknown) {
        setCameraError(
          err instanceof Error ? err.message : "خطا در پردازش تصویر انتخاب‌شده."
        );
      } finally {
        setUploadingPhoto(false);
      }
    },
    [onCaptureComplete, stopCamera]
  );

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    void processImageFile(file, "gallery");
  };

  // Global clipboard paste handler (Ctrl+V / Cmd+V) when viewing the scanner
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (uploadingPhoto || isAnalyzingExternal || quickModalOpen) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            void processImageFile(file, "paste");
            break;
          }
        }
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [isAnalyzingExternal, processImageFile, quickModalOpen, uploadingPhoto]);

  const alignmentChecks = [
    {
      key: "straight",
      label: "نگاه مستقیم به دوربین",
      ok: alignment.faceDetected && alignment.isStraightYaw,
      value: alignment.faceDetected ? `${formatFaNumber(Math.abs(alignment.yawDeg), 1)}°` : "—",
    },
    {
      key: "roll",
      label: "تراز افقی سر (بدون کجی)",
      ok: alignment.faceDetected && alignment.isLevelRoll,
      value: alignment.faceDetected ? `${formatFaNumber(Math.abs(alignment.rollDeg), 1)}°` : "—",
    },
    {
      key: "distance",
      label: "فاصله استاندارد (~۷۰ سانت)",
      ok: alignment.faceDetected && alignment.isGoodDistance && alignment.isCentered,
      value: alignment.faceDetected
        ? alignment.isGoodDistance
          ? "مناسب"
          : alignment.faceWidthRatio < MIN_FACE_DISTANCE_RATIO
            ? "دور"
            : "نزدیک"
        : "—",
    },
    {
      key: "lighting",
      label: "نورپردازی یکنواخت چهره",
      ok: alignment.isGoodLighting,
      value: `${formatFaNumber(alignment.lightingScore)}٪`,
    },
  ];

  return (
    <div className="space-y-10 sm:space-y-12 animate-atelier-in">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Primary Viewfinder Column */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!cameraActive && !isDraggingFile) setIsDraggingFile(true);
            }}
            onDragLeave={(e) => {
              if (e.currentTarget === e.target || !e.currentTarget.contains(e.relatedTarget as Node)) {
                setIsDraggingFile(false);
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingFile(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void processImageFile(file, "drop");
            }}
            className={`relative w-full aspect-[3/4] sm:aspect-[4/5] max-h-[76vh] rounded-3xl overflow-hidden bg-[#1B1E1B] border shadow-[0_18px_48px_-24px_rgba(22,23,21,0.45)] transition-colors ${
              isDraggingFile ? "border-[#34D399] ring-2 ring-[#34D399]/50" : "border-[#2C302C]"
            } ${!cameraActive ? "min-h-[460px]" : ""}`}
          >
            {/* Drag & Drop feedback overlay */}
            {isDraggingFile && (
              <div className="absolute inset-0 z-30 bg-[#0F5C4D]/88 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center text-white">
                <ImagePlus className="w-12 h-12 mb-3" />
                <div className="text-lg font-extrabold">تصویر را اینجا رها کنید</div>
                <p className="text-xs text-white/85 mt-1">
                  بلافاصله تحلیل و به گزارش شخصی منتقل می‌شوید
                </p>
              </div>
            )}

            {/* Video feed */}
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover transition-opacity duration-300 ${
                cameraActive ? "opacity-100" : "opacity-0 pointer-events-none"
              } ${facingMode === "user" ? "-scale-x-100" : ""}`}
            />

            {/* Live precision caliper canvas */}
            {cameraActive && (
              <canvas
                ref={overlayCanvasRef}
                className="absolute inset-0 w-full h-full pointer-events-none"
              />
            )}

            {/* Pre-launch editorial studio portrait state */}
            {!cameraActive && (
              <div className="absolute inset-0">
                <img
                  src="/images/hero-scanner.jpg"
                  alt="نمونه وضعیت استاندارد تمام‌رخ برای تشخیص فرم صورت"
                  className="w-full h-full object-cover object-[center_22%] -translate-y-[8%] scale-[1.06]"
                />

                {/* Subtle atmospheric gradient scrim for crisp legibility */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#111411] via-[#111411]/35 via-35% to-[#111411]/25"
                />

                {/* Subtle biometric framing brackets & animated caliper preview */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-[7%] bottom-[38%] flex items-center justify-center pointer-events-none"
                >
                  <svg
                    viewBox="0 0 260 320"
                    fill="none"
                    className="w-[56%] max-w-[270px] h-auto animate-reticle"
                  >
                    {/* Corner viewfinder brackets */}
                    <path d="M22 64V34C22 26 28 20 36 20H66" stroke="#FFFFFF" strokeWidth="1.75" strokeOpacity="0.72" strokeLinecap="round" />
                    <path d="M238 64V34C238 26 232 20 224 20H194" stroke="#FFFFFF" strokeWidth="1.75" strokeOpacity="0.72" strokeLinecap="round" />
                    <path d="M22 256V286C22 294 28 300 36 300H66" stroke="#FFFFFF" strokeWidth="1.75" strokeOpacity="0.72" strokeLinecap="round" />
                    <path d="M238 256V286C238 294 232 300 224 300H194" stroke="#FFFFFF" strokeWidth="1.75" strokeOpacity="0.72" strokeLinecap="round" />

                    {/* Soft face ellipse & anthropometric vertical axis */}
                    <ellipse cx="130" cy="176" rx="76" ry="122" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="1.1" strokeDasharray="5 5" />
                    <line x1="130" y1="50" x2="130" y2="298" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="1" strokeDasharray="3 4" />
                    {/* Forehead line */}
                    <line x1="76" y1="86" x2="184" y2="86" stroke="#FFFFFF" strokeOpacity="0.86" strokeWidth="1.35" />
                    <circle cx="76" cy="86" r="2.6" fill="#FFFFFF" />
                    <circle cx="184" cy="86" r="2.6" fill="#FFFFFF" />
                    {/* Cheekbone accent line */}
                    <line x1="58" y1="164" x2="202" y2="164" stroke="#34D399" strokeOpacity="0.95" strokeWidth="1.85" />
                    <circle cx="58" cy="164" r="3" fill="#34D399" />
                    <circle cx="202" cy="164" r="3" fill="#34D399" />
                    {/* Jawline warm brass line */}
                    <line x1="78" y1="268" x2="182" y2="268" stroke="#EAB308" strokeOpacity="0.92" strokeWidth="1.45" />
                    <circle cx="78" cy="268" r="2.6" fill="#EAB308" />
                    <circle cx="182" cy="268" r="2.6" fill="#EAB308" />
                  </svg>
                </div>

                {/* Top quiet legend */}
                <div className="absolute top-4 inset-x-4 flex items-center justify-between text-[11px] text-white/85">
                  <span className="inline-flex items-center gap-1.5 backdrop-blur-sm bg-black/35 px-2.5 py-1 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
                    <span>۴۷۸ نقطه سه‌بعدی چهره</span>
                  </span>
                  <span className="backdrop-blur-sm bg-black/35 px-2.5 py-1 rounded-full">
                    رها کردن عکس یا Ctrl+V
                  </span>
                </div>

                {/* Bottom content & primary CTAs */}
                <div className="absolute bottom-0 inset-x-0 p-5 sm:p-7 flex flex-col items-start text-right">
                  {uploadingPhoto && (
                    <div className="mb-3 inline-flex items-center gap-2 text-xs text-white bg-[#0F5C4D] px-3 py-1.5 rounded-full">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>در حال آماده‌سازی تصویر...</span>
                    </div>
                  )}

                  <h1 className="text-2xl sm:text-[28px] font-extrabold text-white leading-snug mb-1.5">
                    {userProfile
                      ? `${userProfile.name} عزیز، آماده اسکن چهره هستید؟`
                      : "فرم صورت و استایل اختصاصی شما در ۳۰ ثانیه"}
                  </h1>
                  <p className="text-xs sm:text-sm text-white/82 max-w-md leading-relaxed mb-4">
                    {userProfile
                      ? activeProfileIsChild
                        ? "پیشنهادهای ایمن و ویژه کودک (عینک سایز کوچک و مدل موی راحت) آماده فیلتر شدن است."
                        : userProfile.gender === "female"
                          ? "پیشنهادهای اختصاصی عینک، مدل مو، ابرو و یقه لباس برای شما آماده فیلتر شدن است."
                          : "پیشنهادهای اختصاصی عینک، مدل ریش و مدل مو برای شما آماده فیلتر شدن است."
                      : "اول با ۳ نکته ساده نحوه اسکن را ببینید، نام و سن و جنسیت را وارد کنید تا خروجی دقیقاً برای خودتان شخصی‌سازی شود."}
                  </p>

                  {onboardingStep < 3 && !userProfile ? (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full max-w-md">
                      <button
                        type="button"
                        onMouseEnter={() => prefetchFaceLandmarker()}
                        onTouchStart={() => prefetchFaceLandmarker()}
                        onClick={handleGoToStep2}
                        className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] active:scale-[0.98] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-all whitespace-nowrap cursor-pointer"
                      >
                        <User className="w-4 h-4" />
                        <span>شروع · وارد کردن مشخصات</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => requireProfileOrRun(() => fileInputRef.current?.click())}
                        className="min-h-[48px] px-5 py-3 rounded-xl bg-white/14 hover:bg-white/22 backdrop-blur-md border border-white/20 active:scale-[0.98] text-white text-sm font-medium flex items-center justify-center gap-2 transition-all whitespace-nowrap cursor-pointer"
                      >
                        <ImagePlus className="w-4 h-4" />
                        <span>آپلود عکس</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full max-w-md">
                      <button
                        type="button"
                        onMouseEnter={() => prefetchFaceLandmarker()}
                        onTouchStart={() => prefetchFaceLandmarker()}
                        onClick={() => requireProfileOrRun(() => startCamera(facingMode))}
                        disabled={uploadingPhoto || isAnalyzingExternal}
                        className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] active:scale-[0.98] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-all whitespace-nowrap cursor-pointer disabled:opacity-50"
                      >
                        <Camera className="w-4 h-4" />
                        <span>روشن کردن دوربین</span>
                      </button>

                      <button
                        type="button"
                        onMouseEnter={() => prefetchFaceLandmarker()}
                        onTouchStart={() => prefetchFaceLandmarker()}
                        onClick={() => requireProfileOrRun(() => fileInputRef.current?.click())}
                        disabled={uploadingPhoto || isAnalyzingExternal}
                        className="min-h-[48px] px-5 py-3 rounded-xl bg-white/14 hover:bg-white/22 backdrop-blur-md border border-white/20 active:scale-[0.98] text-white text-sm font-medium flex items-center justify-center gap-2 transition-all whitespace-nowrap cursor-pointer disabled:opacity-50"
                      >
                        <ImagePlus className="w-4 h-4" />
                        <span>انتخاب از گالری</span>
                      </button>
                    </div>
                  )}

                  <div className="mt-3.5 w-full max-w-md flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    {onQuickShapeSelect ? (
                      <button
                        type="button"
                        onClick={() => setQuickModalOpen(true)}
                        className="text-[#A7F3D0] hover:text-white font-semibold underline-offset-4 hover:underline inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>عکس ندارید؟ انتخاب سریع در ۱۰ ثانیه</span>
                      </button>
                    ) : (
                      <span />
                    )}
                    <span className="inline-flex items-center gap-1 text-white/70">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
                      <span>پردازش خصوصی روی دستگاه</span>
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Top overlay bar when camera is active */}
            {cameraActive && (
              <div className="absolute top-0 inset-x-0 p-3.5 sm:p-4 bg-gradient-to-b from-black/75 via-black/35 to-transparent flex items-center justify-between gap-3">
                <div className="text-xs sm:text-sm font-medium text-white leading-snug">
                  {modelState === "loading" ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      در حال بارگذاری سنسور نقاط چهره...
                    </span>
                  ) : (
                    alignment.primaryHint
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowCalipers((v) => !v)}
                    title={showCalipers ? "مخفی کردن خطوط اندازه‌گیری" : "نمایش خطوط اندازه‌گیری"}
                    aria-label={showCalipers ? "مخفی کردن خطوط اندازه‌گیری" : "نمایش خطوط اندازه‌گیری"}
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-black/45 hover:bg-black/65 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
                  >
                    {showCalipers ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleCameraFacing}
                    title="تعویض دوربین جلو و عقب"
                    aria-label="تعویض دوربین جلو و عقب"
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-black/45 hover:bg-black/65 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
                  >
                    <FlipHorizontal2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Bottom thumb-zone camera controls when active */}
            {cameraActive && (
              <div className="absolute bottom-0 inset-x-0 p-4 sm:p-5 bg-gradient-to-t from-black/85 via-black/45 to-transparent">
                {/* Auto-capture countdown bar */}
                {holdProgress > 0 && (
                  <div className="mb-3 max-w-xs mx-auto">
                    <div className="h-1.5 w-full bg-white/20 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#34D399] transition-transform duration-75 origin-right"
                        style={{ transform: `scaleX(${holdProgress})` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-4 max-w-sm mx-auto">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-white/12 hover:bg-white/20 text-white text-xs font-medium flex items-center justify-center gap-1.5 backdrop-blur-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <span className="hidden sm:inline">گالری</span>
                  </button>

                  {/* Primary Shutter Trigger */}
                  <button
                    type="button"
                    onClick={() => captureFromVideo("manual")}
                    disabled={modelState === "loading"}
                    aria-label="ثبت تصویر و تحلیل فرم صورت"
                    className="relative w-16 h-16 rounded-full bg-white p-1.5 shadow-lg active:scale-95 transition-transform cursor-pointer disabled:opacity-50"
                  >
                    <span
                      className={`block w-full h-full rounded-full border-2 transition-colors ${
                        alignment.allReady
                          ? "bg-[#0F5C4D] border-[#0F5C4D]"
                          : "bg-[#161715] border-[#161715]"
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => setAutoCapture((v) => !v)}
                    className={`min-h-[44px] px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 backdrop-blur-sm transition-colors cursor-pointer whitespace-nowrap ${
                      autoCapture
                        ? "bg-[#0F5C4D] text-white"
                        : "bg-white/12 text-white/85 hover:bg-white/20"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{autoCapture ? "ثبت خودکار" : "ثبت دستی"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Hidden file input for photo upload */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileUpload}
            className="hidden"
          />

          {/* Error alert */}
          {cameraError && (
            <div
              role="alert"
              className="flex items-start gap-3 p-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">{cameraError}</div>
              <button
                type="button"
                onClick={() => startCamera(facingMode)}
                className="shrink-0 min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-[#FECACA] text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2] transition-colors cursor-pointer whitespace-nowrap"
              >
                تلاش مجدد
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Guided 3-Step Flow (1. How to scan -> 2. Profile -> 3. Scan & Live Telemetry) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Compact 3-Step Progress Switcher */}
          {!cameraActive && (
            <nav
              aria-label="مراحل شروع اسکن"
              className="atelier-card rounded-2xl p-1.5 grid grid-cols-3 gap-1"
            >
              {(
                [
                  { step: 1, label: "۱. راهنما" },
                  { step: 2, label: "۲. مشخصات" },
                  { step: 3, label: "۳. اسکن" },
                ] as const
              ).map((item) => {
                const active = onboardingStep === item.step;
                const completed =
                  (item.step === 1 && onboardingStep > 1) ||
                  (item.step === 2 && Boolean(userProfile));
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => {
                      if (item.step === 3 && !userProfile && onUserProfileChange) {
                        handleGoToStep2();
                        return;
                      }
                      setOnboardingStep(item.step);
                    }}
                    className={`min-h-[40px] rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      active
                        ? "bg-[#0F5C4D] text-white shadow-xs"
                        : completed
                          ? "bg-[#EDF4F2] text-[#0F5C4D] hover:bg-[#DCEBE6]"
                          : "text-[#555650] hover:bg-[#F3F1EC]"
                    }`}
                  >
                    {completed && !active && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {/* STEP 1: Explain how to scan to first-time visitors */}
          {!cameraActive && onboardingStep === 1 && (
            <section className="atelier-card rounded-2xl p-5 sm:p-6 space-y-5 animate-atelier-in">
              <div>
                <div className="text-xs font-semibold text-[#A87F43] mb-1">
                  قدم اول · آشنایی سریع
                </div>
                <h2 className="text-lg font-extrabold text-[#161715] leading-snug">
                  اسکن چهره در رخ‌سنج چطور کار می‌کند؟
                </h2>
                <p className="text-xs sm:text-sm text-[#555650] leading-relaxed mt-1.5">
                  قبل از روشن کردن دوربین، فقط این ۳ نکته ساده را رعایت کنید تا نتیجه دقیقاً با فرم صورت شما هماهنگ شود:
                </p>
              </div>

              <ol className="space-y-3">
                <li className="flex items-start gap-3 p-3 rounded-xl bg-[#F6F5F1]">
                  <span className="w-7 h-7 rounded-lg bg-white border border-[#E4E0D8] text-xs font-bold text-[#0F5C4D] flex items-center justify-center shrink-0">
                    ۰۱
                  </span>
                  <div className="text-xs sm:text-sm leading-relaxed">
                    <div className="font-bold text-[#161715]">نگاه مستقیم و نور طبیعی</div>
                    <div className="text-[#555650] text-xs">
                      روبه‌روی پنجره یا نور مستقیم بایستید و گوشی را هم‌سطح چشم نگه دارید.
                    </div>
                  </div>
                </li>
                <li className="flex items-start gap-3 p-3 rounded-xl bg-[#F6F5F1]">
                  <span className="w-7 h-7 rounded-lg bg-white border border-[#E4E0D8] text-xs font-bold text-[#0F5C4D] flex items-center justify-center shrink-0">
                    ۰۲
                  </span>
                  <div className="text-xs sm:text-sm leading-relaxed">
                    <div className="font-bold text-[#161715]">کنار زدن مو از پیشانی</div>
                    <div className="text-[#555650] text-xs">
                      عینک یا چتری را کنار بزنید تا پیشانی، گونه‌ها و خط فک کامل دیده شوند.
                    </div>
                  </div>
                </li>
                <li className="flex items-start gap-3 p-3 rounded-xl bg-[#F6F5F1]">
                  <span className="w-7 h-7 rounded-lg bg-white border border-[#E4E0D8] text-xs font-bold text-[#0F5C4D] flex items-center justify-center shrink-0">
                    ۰۳
                  </span>
                  <div className="text-xs sm:text-sm leading-relaxed">
                    <div className="font-bold text-[#161715]">دریافت ۳ پیشنهاد مخصوص شما</div>
                    <div className="text-[#555650] text-xs">
                      در قدم بعد نام، سن و جنسیت را می‌گیریم تا عینک، مدل مو و ریش فقط برای خودتان فیلتر شود.
                    </div>
                  </div>
                </li>
              </ol>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onMouseEnter={() => prefetchFaceLandmarker()}
                  onClick={handleGoToStep2}
                  className="w-full min-h-[48px] px-5 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] active:scale-[0.99] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
                >
                  <span>فهمیدم · وارد کردن مشخصات</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
                {userProfile && (
                  <button
                    type="button"
                    onClick={() => setOnboardingStep(3)}
                    className="w-full min-h-[40px] rounded-xl text-xs font-semibold text-[#0F5C4D] hover:bg-[#EDF4F2] transition-colors cursor-pointer"
                  >
                    ادامه با پروفایل «{userProfile.name}»
                  </button>
                )}
              </div>
            </section>
          )}

          {/* STEP 2: Personal profile form (Name, Age, Gender) */}
          {!cameraActive && onboardingStep === 2 && (
            <section
              className={`atelier-card rounded-2xl p-5 sm:p-6 space-y-4 animate-atelier-in transition-shadow ${
                profileHighlight ? "ring-2 ring-[#0F5C4D]" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[#A87F43] mb-1">
                    قدم دوم · شخصی‌سازی خروجی
                  </div>
                  <h2 className="text-lg font-extrabold text-[#161715]">
                    این تحلیل برای چه کسی انجام می‌شود؟
                  </h2>
                  <p className="text-xs text-[#555650] mt-1 leading-relaxed">
                    پیشنهادها دقیقاً بر اساس نام، سن و جنسیت شما چیده می‌شوند تا هیچ پیشنهاد بی‌ربطی نمایش داده نشود.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOnboardingStep(1)}
                  className="shrink-0 min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-[#555650] hover:bg-[#F3F1EC] inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>راهنما</span>
                </button>
              </div>

              <form onSubmit={handleSubmitProfile} className="space-y-4" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="rokhsanj-name"
                      className="block text-xs font-bold text-[#2D2F2B] mb-1.5"
                    >
                      نام
                    </label>
                    <input
                      ref={nameInputRef}
                      id="rokhsanj-name"
                      type="text"
                      value={draftName}
                      onChange={(e) => {
                        setDraftName(e.target.value);
                        if (profileError) setProfileError(null);
                      }}
                      placeholder="مثلاً علی یا سارا"
                      autoComplete="given-name"
                      className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#FBFBF9] border border-[#DFDBD2] focus:border-[#0F5C4D] focus:ring-2 focus:ring-[#0F5C4D]/15 text-sm text-[#161715] outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="rokhsanj-age"
                      className="block text-xs font-bold text-[#2D2F2B] mb-1.5"
                    >
                      سن
                    </label>
                    <input
                      id="rokhsanj-age"
                      type="text"
                      inputMode="numeric"
                      value={draftAge}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/[^0-9۰-۹٠-٩]/g, "").slice(0, 3);
                        setDraftAge(raw);
                        if (profileError) setProfileError(null);
                      }}
                      placeholder="مثلاً ۲۶"
                      className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#FBFBF9] border border-[#DFDBD2] focus:border-[#0F5C4D] focus:ring-2 focus:ring-[#0F5C4D]/15 text-sm tabular-nums text-[#161715] outline-none transition-all"
                    />
                  </div>
                </div>

                {isDraftChild && (
                  <div className="p-3 rounded-xl bg-[#EDF4F2] border border-[#CBE0D9] text-xs text-[#0F5C4D] leading-relaxed flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      <strong>حالت ویژه کودک فعال می‌شود:</strong> فقط عینک‌های سبک و ایمن سایز کوچک (۴۰ تا ۴۶ میلی‌متر) و مدل موی راحت کودکانه نمایش داده می‌شود.
                    </span>
                  </div>
                )}

                <div>
                  <span className="block text-xs font-bold text-[#2D2F2B] mb-2">
                    جنسیت (برای فیلتر دقیق پیشنهادها)
                  </span>
                  <div
                    role="radiogroup"
                    aria-label="انتخاب جنسیت"
                    className="grid grid-cols-2 gap-2.5"
                  >
                    {(
                      [
                        {
                          id: "male",
                          label: "آقا",
                          desc: isDraftChild
                            ? "عینک ایمن · موی کودک"
                            : "عینک · ریش · مو",
                        },
                        {
                          id: "female",
                          label: "خانم",
                          desc: isDraftChild
                            ? "عینک ایمن · موی کودک"
                            : "عینک · مو · ابرو و یقه",
                        },
                      ] as const
                    ).map((opt) => {
                      const active = draftGender === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            setDraftGender(opt.id);
                            if (profileError) setProfileError(null);
                          }}
                          className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer flex flex-col gap-0.5 ${
                            active
                              ? "bg-[#EDF4F2] border-[#0F5C4D] ring-1 ring-[#0F5C4D]"
                              : "bg-[#FBFBF9] border-[#E4E0D8] hover:border-[#C9C5BC]"
                          }`}
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="text-sm font-extrabold text-[#161715]">
                              {opt.label}
                            </span>
                            <span
                              className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                active
                                  ? "bg-[#0F5C4D] border-[#0F5C4D] text-white"
                                  : "border-[#C9C5BC]"
                              }`}
                            >
                              {active && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                            </span>
                          </span>
                          <span className="text-[11px] text-[#555650]">{opt.desc}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {profileError && (
                  <div
                    role="alert"
                    className="p-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B]"
                  >
                    {profileError}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[48px] px-5 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] active:scale-[0.99] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
                >
                  <span>تأیید و رفتن به اسکن چهره</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </form>
            </section>
          )}

          {/* STEP 3: Active Profile Summary & Scan Actions (always visible when cameraActive) */}
          {(cameraActive || onboardingStep === 3) && (
            <>
              {userProfile && (
                <section className="atelier-card rounded-2xl p-4 flex items-center justify-between gap-3 animate-atelier-in">
                  <div className="min-w-0 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#EDF4F2] text-[#0F5C4D] flex items-center justify-center font-extrabold text-sm shrink-0">
                      {userProfile.name.slice(0, 1)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-[#161715] truncate">
                        {userProfile.name}
                      </div>
                      <div className="text-xs text-[#555650] flex items-center gap-1.5">
                        <span className="font-semibold text-[#0F5C4D]">
                          {activeProfileIsChild
                            ? "کودک"
                            : userProfile.gender === "female"
                              ? "خانم"
                              : "آقا"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatFaNumber(userProfile.age)} سال</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (cameraActive) stopCamera();
                      handleGoToStep2();
                    }}
                    className="shrink-0 min-h-[38px] px-3 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E3DA] text-xs font-semibold text-[#2D2F2B] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>ویرایش</span>
                  </button>
                </section>
              )}

              {!cameraActive && (
                <section className="atelier-card rounded-2xl p-5 space-y-3.5 animate-atelier-in">
                  <div>
                    <div className="text-xs font-semibold text-[#0F5C4D] mb-1">
                      قدم سوم · ثبت تصویر چهره
                    </div>
                    <h2 className="text-base font-extrabold text-[#161715]">
                      همه‌چیز برای اسکن اختصاصی آماده است
                    </h2>
                    <p className="text-xs text-[#555650] mt-1 leading-relaxed">
                      دوربین را روشن کنید یا یک عکس تمام‌رخ از گالری انتخاب کنید (پشتیبانی از کشیدن و رها کردن یا Ctrl+V).
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onMouseEnter={() => prefetchFaceLandmarker()}
                      onClick={() => startCamera(facingMode)}
                      disabled={uploadingPhoto || isAnalyzingExternal}
                      className="min-h-[46px] px-4 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Camera className="w-4 h-4" />
                      <span>شروع با دوربین</span>
                    </button>
                    <button
                      type="button"
                      onMouseEnter={() => prefetchFaceLandmarker()}
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingPhoto || isAnalyzingExternal}
                      className="min-h-[46px] px-4 rounded-xl bg-[#F3F1EC] hover:bg-[#E7E3DA] text-[#161715] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <ImagePlus className="w-4 h-4" />
                      <span>انتخاب از گالری</span>
                    </button>
                  </div>

                  {onQuickShapeSelect && (
                    <button
                      type="button"
                      onClick={() => setQuickModalOpen(true)}
                      className="w-full min-h-[38px] rounded-xl text-xs font-semibold text-[#0F5C4D] hover:bg-[#EDF4F2] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>الان عکس ندارید؟ انتخاب سریع فرم صورت در ۱۰ ثانیه</span>
                    </button>
                  )}
                </section>
              )}

              {/* Live Precision Alignment Checklist */}
              <section className="atelier-card rounded-2xl p-5">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="text-sm font-bold text-[#161715]">
                    کنترل دقت اندازه‌گیری
                  </h2>
                  <span
                    className={`text-xs font-medium inline-flex items-center gap-1.5 ${
                      cameraActive && alignment.allReady ? "text-[#0F5C4D]" : "text-[#75766F]"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        cameraActive
                          ? alignment.allReady
                            ? "bg-[#0F5C4D]"
                            : "bg-[#A87F43]"
                          : "bg-[#C9C5BC]"
                      }`}
                    />
                    {cameraActive
                      ? alignment.allReady
                        ? "آماده ثبت"
                        : "در حال تنظیم"
                      : "منتظر دوربین"}
                  </span>
                </div>

                <div className="divide-y divide-[#ECE9E2]">
                  {alignmentChecks.map((item) => (
                    <div
                      key={item.key}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                            item.ok
                              ? "bg-[#0F5C4D] text-white"
                              : "bg-[#EFECE6] text-[#8E9189]"
                          }`}
                        >
                          <Check className="w-3 h-3 stroke-[2.5]" />
                        </span>
                        <span className="text-sm text-[#2D2F2B]">{item.label}</span>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-[#555650]">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Live geometric proportion readout when tracking */}
                {liveRatios && (
                  <div className="mt-5 pt-4 border-t border-[#ECE9E2]">
                    <div className="text-xs font-medium text-[#75766F] mb-3">
                      قرائت زنده تناسبات هندسی چهره
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="p-3 rounded-xl bg-[#F6F5F1]">
                        <div className="text-xs text-[#75766F] mb-1">نسبت طول به عرض</div>
                        <div className="text-base font-bold font-mono tabular-nums text-[#161715]">
                          {formatFaNumber(liveRatios.lengthToWidth, 2)}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#F6F5F1]">
                        <div className="text-xs text-[#75766F] mb-1">زاویه استخوان فک</div>
                        <div className="text-base font-bold font-mono tabular-nums text-[#161715]">
                          {formatFaNumber(liveRatios.jawAngle, 0)}°
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#F6F5F1]">
                        <div className="text-xs text-[#75766F] mb-1">پیشانی به گونه</div>
                        <div className="text-base font-bold font-mono tabular-nums text-[#161715]">
                          {formatFaNumber(liveRatios.foreheadToCheek * 100, 0)}٪
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#F6F5F1]">
                        <div className="text-xs text-[#75766F] mb-1">فک به گونه</div>
                        <div className="text-base font-bold font-mono tabular-nums text-[#161715]">
                          {formatFaNumber(liveRatios.jawToCheek * 100, 0)}٪
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {cameraActive && (
                  <div className="mt-4 pt-4 border-t border-[#ECE9E2] flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#555650]">
                      <Sun className="w-3.5 h-3.5 text-[#A87F43]" />
                      <span>ثبت دستی هم همیشه فعال است</span>
                    </span>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="min-h-[38px] px-2 text-xs font-semibold text-[#991B1B] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      بستن دوربین
                    </button>
                  </div>
                )}
              </section>
            </>
          )}

          {!cameraActive && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#75766F] px-1">
              <div className="inline-flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-0.5 bg-[#34D399] rounded-full" />
                  گونه
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-0.5 bg-[#75766F] rounded-full" />
                  پیشانی
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-0.5 bg-[#EAB308] rounded-full" />
                  فک
                </span>
              </div>
              {onboardingStep === 3 && (
                <button
                  type="button"
                  onClick={() => startCamera(facingMode)}
                  className="min-h-[36px] px-2 inline-flex items-center gap-1 font-semibold text-[#0F5C4D] hover:underline cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>راه‌اندازی سریع</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Editorial Style Guides Discovery Strip (Visible when camera is off) */}
      {!cameraActive && (
        <section aria-labelledby="explore-guides-heading" className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2
                id="explore-guides-heading"
                className="text-lg sm:text-xl font-bold text-[#161715] tracking-tight"
              >
                راهنماهای تخصصی استایل رخ‌سنج
              </h2>
              <p className="text-xs sm:text-sm text-[#555650] mt-1">
                حتی پیش از اسکن دوربین می‌توانید کاتالوگ‌های کامل عینک، ریش، مو و اطلس فرم‌های صورت را بررسی کنید.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {EDITORIAL_GUIDES.map((guide) => (
              <a
                key={guide.href}
                href={guide.href}
                onClick={(e) => {
                  if (onNavigate) {
                    e.preventDefault();
                    onNavigate(guide.href);
                  }
                }}
                className="group atelier-card atelier-card-hover rounded-2xl overflow-hidden flex flex-col cursor-pointer"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EFECE6]">
                  <img
                    src={guide.image}
                    alt={guide.alt}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#161715] group-hover:text-[#0F5C4D] transition-colors truncate">
                      {guide.title}
                    </h3>
                    <p className="text-xs text-[#75766F] mt-0.5 truncate">
                      {guide.subtitle}
                    </p>
                  </div>
                  <ArrowLeft className="w-4 h-4 text-[#75766F] group-hover:text-[#0F5C4D] group-hover:-translate-x-0.5 transition-all shrink-0" />
                </div>
              </a>
            ))}
          </div>
        </section>
      )}
      {/* Quick 10-second Zero-Camera Shape Picker */}
      {onQuickShapeSelect && (
        <QuickShapeModal
          open={quickModalOpen}
          initialStyle={userProfile?.gender ?? stylePreference}
          skipStyleStep={Boolean(userProfile)}
          onClose={() => setQuickModalOpen(false)}
          onComplete={(shapeId, pref) => {
            setQuickModalOpen(false);
            onQuickShapeSelect(shapeId, pref);
          }}
        />
      )}
    </div>
  );
}
