export interface OptimizedJpegResult {
  dataUrl: string;
  base64: string;
  width: number;
  height: number;
  approxBytes: number;
  quality: number;
}

const DEFAULT_MAX_DIMENSION = 800;
const DEFAULT_INITIAL_QUALITY = 0.8;
const TARGET_MAX_BYTES = 220_000;

export function renderOptimizedJpeg(
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
  srcWidth: number,
  srcHeight: number,
  options?: {
    maxDimension?: number;
    initialQuality?: number;
    mirrorX?: boolean;
  }
): OptimizedJpegResult {
  const maxDimension = options?.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const initialQuality = options?.initialQuality ?? DEFAULT_INITIAL_QUALITY;
  const mirrorX = options?.mirrorX ?? false;

  const safeW = Math.max(1, srcWidth);
  const safeH = Math.max(1, srcHeight);
  const scale = Math.min(1, maxDimension / Math.max(safeW, safeH));
  const width = Math.max(1, Math.round(safeW * scale));
  const height = Math.max(1, Math.round(safeH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("خطا در آماده‌سازی تصویر.");
  }

  // Paint a clean white backdrop so transparent PNG/WebP inputs never turn black in JPEG
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  if (mirrorX) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, 0, 0, width, height);

  // Adaptive JPEG compression to keep upload fast and resilient against server timeouts
  const qualitySteps = [initialQuality, 0.72, 0.62];
  let quality = qualitySteps[0];
  let dataUrl = canvas.toDataURL("image/jpeg", quality);
  let base64 = dataUrl.split(",")[1] ?? "";
  let approxBytes = Math.round((base64.length * 3) / 4);

  for (let i = 1; i < qualitySteps.length && approxBytes > TARGET_MAX_BYTES; i++) {
    quality = qualitySteps[i];
    dataUrl = canvas.toDataURL("image/jpeg", quality);
    base64 = dataUrl.split(",")[1] ?? "";
    approxBytes = Math.round((base64.length * 3) / 4);
  }

  return {
    dataUrl,
    base64,
    width,
    height,
    approxBytes,
    quality,
  };
}
