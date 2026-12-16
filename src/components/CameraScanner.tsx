import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  FlipHorizontal2,
  ImagePlus,
  Loader2,
  RefreshCw,
  ScanFace,
  Sparkles,
  Sun,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  GeometricAssessment,
  NormalizedPoint,
  PoseAlignmentStatus,
  StylePreference,
} from "../types/face";
import {
  analyzeFaceGeometry,
  averageLandmarks,
  estimateLightingScore,
  evaluatePoseAlignment,
  extractKeypoints,
} from "../lib/faceGeometry";
import { getImageFaceLandmarker, getVideoFaceLandmarker } from "../lib/faceLandmarkerService";
import { formatFaNumber } from "../data/faceShapes";
import { logBehavior } from "../lib/behaviorLogger";

export interface CapturedFacePayload {
  capturedImageDataUrl: string;
  thumbnailDataUrl: string;
  imageBase64: string;
  mimeType: "image/jpeg";
  geometric: GeometricAssessment | null;
}

interface CameraScannerProps {
  stylePreference: StylePreference;
  onStylePreferenceChange: (pref: StylePreference) => void;
  onCaptureComplete: (payload: CapturedFacePayload) => void;
  isAnalyzingExternal: boolean;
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

const AUTO_CAPTURE_HOLD_MS = 1250;

export function CameraScanner({
  stylePreference,
  onStylePreferenceChange,
  onCaptureComplete,
  isAnalyzingExternal,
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

  const autoCaptureRef = useRef(autoCapture);
  const showCalipersRef = useRef(showCalipers);
  const facingModeRef = useRef(facingMode);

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

      // Render crisp portrait JPEG (max 768px dimension for fast reliable upload)
      const maxDim = 768;
      const scale = Math.min(1, maxDim / Math.max(vw, vh));
      const outW = Math.round(vw * scale);
      const outH = Math.round(vh * scale);

      const captureCanvas = document.createElement("canvas");
      captureCanvas.width = outW;
      captureCanvas.height = outH;
      const ctx = captureCanvas.getContext("2d");
      if (!ctx) return;

      if (isFront) {
        ctx.translate(outW, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, outW, outH);
      const fullDataUrl = captureCanvas.toDataURL("image/jpeg", 0.84);
      const base64 = fullDataUrl.split(",")[1] ?? "";

      // Create compact thumbnail for localStorage history
      const thumbMax = 260;
      const thumbScale = Math.min(1, thumbMax / Math.max(vw, vh));
      const thumbCanvas = document.createElement("canvas");
      thumbCanvas.width = Math.round(vw * thumbScale);
      thumbCanvas.height = Math.round(vh * thumbScale);
      const tCtx = thumbCanvas.getContext("2d");
      if (tCtx) {
        if (isFront) {
          tCtx.translate(thumbCanvas.width, 0);
          tCtx.scale(-1, 1);
        }
        tCtx.drawImage(video, 0, 0, thumbCanvas.width, thumbCanvas.height);
      }
      const thumbDataUrl = thumbCanvas.toDataURL("image/jpeg", 0.72);

      stopCamera();
      onCaptureComplete({
        capturedImageDataUrl: fullDataUrl,
        thumbnailDataUrl: thumbDataUrl,
        imageBase64: base64,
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

      // 1. Subtle oval positioning guide
      const cx = cw / 2;
      const cy = ch * 0.47;
      const rx = Math.min(cw * 0.34, ch * 0.25);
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

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingPhoto(true);
    setCameraError(null);
    stopCamera();

    logBehavior({
      category: "camera",
      section: "اسکن دوربین",
      action: "انتخاب تصویر از گالری",
      details: `${file.name} (${Math.round(file.size / 1024)} KB)`,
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

      // Resize into clean JPEG canvas (max 768px)
      const maxDim = 768;
      const scale = Math.min(1, maxDim / Math.max(iw, ih));
      const outW = Math.round(iw * scale);
      const outH = Math.round(ih * scale);

      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("خطا در پردازش تصویر.");
      ctx.drawImage(img, 0, 0, outW, outH);

      const fullDataUrl = canvas.toDataURL("image/jpeg", 0.84);
      const base64 = fullDataUrl.split(",")[1] ?? "";

      // Thumbnail
      const thumbScale = Math.min(1, 260 / Math.max(iw, ih));
      const thumbCanvas = document.createElement("canvas");
      thumbCanvas.width = Math.round(iw * thumbScale);
      thumbCanvas.height = Math.round(ih * thumbScale);
      const tCtx = thumbCanvas.getContext("2d");
      tCtx?.drawImage(img, 0, 0, thumbCanvas.width, thumbCanvas.height);
      const thumbDataUrl = thumbCanvas.toDataURL("image/jpeg", 0.72);

      // Run MediaPipe Image FaceLandmarker to extract exact 478-point geometric ratios
      let geometric: GeometricAssessment | null = null;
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
          geometric = analyzeFaceGeometry(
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
        // Proceed with AI visual analysis even if on-device landmarking fails on a photo
      }

      URL.revokeObjectURL(objectUrl);

      onCaptureComplete({
        capturedImageDataUrl: fullDataUrl,
        thumbnailDataUrl: thumbDataUrl,
        imageBase64: base64,
        mimeType: "image/jpeg",
        geometric,
      });
    } catch (err: unknown) {
      setCameraError(
        err instanceof Error ? err.message : "خطا در پردازش تصویر انتخاب‌شده."
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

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
      label: "فاصله استاندارد از لنز",
      ok: alignment.faceDetected && alignment.isGoodDistance && alignment.isCentered,
      value: alignment.faceDetected
        ? alignment.isGoodDistance
          ? "مناسب"
          : alignment.faceWidthRatio < 0.27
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* Primary Viewfinder Column */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        <div
          className={`relative w-full aspect-[3/4] sm:aspect-[4/5] max-h-[72vh] rounded-3xl overflow-hidden bg-[#0E0F11] border border-[#232522] shadow-sm ${
            !cameraActive ? "min-h-[420px]" : ""
          }`}
        >
          {/* Video feed */}
          <video
            ref={videoRef}
            playsInline
            muted
            className={`w-full h-full object-cover transition-opacity duration-200 ${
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

          {/* Pre-launch studio state */}
          {!cameraActive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 sm:p-10 text-center">
              <div className="w-16 h-16 rounded-2xl bg-white/8 border border-white/12 flex items-center justify-center mb-5 text-white">
                {uploadingPhoto ? (
                  <Loader2 className="w-7 h-7 animate-spin" />
                ) : (
                  <ScanFace className="w-8 h-8 stroke-[1.6]" />
                )}
              </div>

              <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight mb-2.5">
                اسکن دقیق فرم صورت با دوربین
              </h1>
              <p className="text-sm text-[#B8BAB3] max-w-md leading-relaxed mb-7">
                اندازه‌گیری زنده ۴۷۸ نقطه چهره برای محاسبه نسبت پیشانی، گونه‌ها و خط فک همراه با تطبیق هوشمند خط رویش مو.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full max-w-sm">
                <button
                  type="button"
                  onClick={() => startCamera(facingMode)}
                  disabled={uploadingPhoto || isAnalyzingExternal}
                  className="w-full sm:w-auto flex-1 min-h-[48px] px-6 py-3 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] active:scale-[0.98] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  <Camera className="w-4 h-4" />
                  <span>روشن کردن دوربین</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingPhoto || isAnalyzingExternal}
                  className="w-full sm:w-auto min-h-[48px] px-5 py-3 rounded-xl bg-white/10 hover:bg-white/16 active:scale-[0.98] text-white text-sm font-medium flex items-center justify-center gap-2 transition-all whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  <ImagePlus className="w-4 h-4" />
                  <span>انتخاب از گالری</span>
                </button>
              </div>

              <p className="mt-6 text-xs text-[#8E9189]">
                پردازش نقاط چهره روی دستگاه انجام می‌شود · تصاویر ذخیره عمومی نمی‌شوند
              </p>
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
                        : "bg-[#141513] border-[#141513]"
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

      {/* Right Column: Live Alignment Telemetry, Style Mode & Accuracy Tips */}
      <div className="lg:col-span-5 flex flex-col gap-6">
        {/* Style preference segmented selector */}
        <section className="bg-white rounded-2xl border border-[#E5E5E0] p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold text-[#141513]">
              نوع پیشنهادهای استایل پس از تشخیص
            </h2>
          </div>
          <div
            role="radiogroup"
            aria-label="نوع پیشنهاد استایل"
            className="grid grid-cols-3 gap-1.5 p-1 bg-[#F2F2EE] rounded-xl"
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
                  onClick={() => onStylePreferenceChange(opt.id)}
                  className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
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
        </section>

        {/* Live Precision Alignment Checklist */}
        <section className="bg-white rounded-2xl border border-[#E5E5E0] p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold text-[#141513]">
              کنترل دقت اندازه‌گیری
            </h2>
            <span className="text-xs text-[#6B6D67]">
              {cameraActive
                ? alignment.allReady
                  ? "آماده ثبت"
                  : "در حال تنظیم"
                : "منتظر دوربین"}
            </span>
          </div>

          <div className="divide-y divide-[#EFEFEA]">
            {alignmentChecks.map((item) => (
              <div
                key={item.key}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                      item.ok
                        ? "bg-[#0F5C4D] text-white"
                        : "bg-[#EFEFEA] text-[#8E9189]"
                    }`}
                  >
                    <Check className="w-3 h-3 stroke-[2.5]" />
                  </span>
                  <span className="text-sm text-[#2D2F2B]">{item.label}</span>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#575854]">
                  {item.value}
                </span>
              </div>
            ))}
          </div>

          {/* Live geometric proportion readout when tracking */}
          {liveRatios && (
            <div className="mt-5 pt-4 border-t border-[#EFEFEA]">
              <div className="text-xs font-medium text-[#6B6D67] mb-3">
                قرائت زنده تناسبات هندسی چهره
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[#F7F7F5]">
                  <div className="text-xs text-[#6B6D67] mb-1">نسبت طول به عرض</div>
                  <div className="text-base font-bold font-mono tabular-nums text-[#141513]">
                    {formatFaNumber(liveRatios.lengthToWidth, 2)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#F7F7F5]">
                  <div className="text-xs text-[#6B6D67] mb-1">زاویه استخوان فک</div>
                  <div className="text-base font-bold font-mono tabular-nums text-[#141513]">
                    {formatFaNumber(liveRatios.jawAngle, 0)}°
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#F7F7F5]">
                  <div className="text-xs text-[#6B6D67] mb-1">پیشانی به گونه</div>
                  <div className="text-base font-bold font-mono tabular-nums text-[#141513]">
                    {formatFaNumber(liveRatios.foreheadToCheek * 100, 0)}٪
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#F7F7F5]">
                  <div className="text-xs text-[#6B6D67] mb-1">فک به گونه</div>
                  <div className="text-base font-bold font-mono tabular-nums text-[#141513]">
                    {formatFaNumber(liveRatios.jawToCheek * 100, 0)}٪
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Practical accuracy protocol */}
        <section className="bg-white rounded-2xl border border-[#E5E5E0] p-5">
          <h2 className="text-sm font-semibold text-[#141513] mb-3.5">
            سه نکته برای حداکثر دقت تشخیص
          </h2>
          <ol className="space-y-2.5 text-sm text-[#4A4C47] leading-relaxed">
            <li className="flex items-start gap-2.5">
              <span className="text-xs font-mono tabular-nums font-semibold text-[#0F5C4D] mt-1">
                ۰۱.
              </span>
              <span>
                موها را از روی پیشانی و شقیقه‌ها کنار بزنید تا خط رویش مو کاملاً دیده شود.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="text-xs font-mono tabular-nums font-semibold text-[#0F5C4D] mt-1">
                ۰۲.
              </span>
              <span>
                گوشی را در فاصله حدود ۴۵ سانتی‌متری و هم‌سطح چشم‌ها نگه دارید تا لنز واید تصویر را کشیده نکند.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="text-xs font-mono tabular-nums font-semibold text-[#0F5C4D] mt-1">
                ۰۳.
              </span>
              <span>
                با حالت چهره خنثی (بدون لبخند عمیق) و در نور طبیعی مستقیم روبه‌روی دوربین قرار بگیرید.
              </span>
            </li>
          </ol>

          {cameraActive && (
            <div className="mt-4 pt-4 border-t border-[#EFEFEA] flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs text-[#575854]">
                <Sun className="w-3.5 h-3.5" />
                <span>می‌توانید هر زمان دکمه ثبت را دستی بزنید</span>
              </span>
              <button
                type="button"
                onClick={stopCamera}
                className="min-h-[40px] px-2 text-xs font-medium text-[#991B1B] hover:underline cursor-pointer whitespace-nowrap"
              >
                بستن دوربین
              </button>
            </div>
          )}
        </section>

        {!cameraActive && (
          <div className="flex items-center justify-between text-xs text-[#6B6D67] px-1">
            <span>خط سبز: عرض گونه · خط سفید: پیشانی · خط طلایی: فک</span>
            <button
              type="button"
              onClick={() => startCamera(facingMode)}
              className="min-h-[40px] px-2 inline-flex items-center gap-1 font-medium text-[#0F5C4D] hover:underline cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>راه‌اندازی سریع</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
