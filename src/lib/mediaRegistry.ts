import { useEffect, useState } from "react";

export type MediaGroup = "glasses" | "beard" | "hair" | "banner";

export interface MediaEntry {
  mobile: string;
  tablet: string;
  desktop: string;
  mobileBytes?: number;
  tabletBytes?: number;
  desktopBytes?: number;
  updatedAt: string;
  mimeType: string;
}

export interface MediaManifest {
  version: number;
  entries: Record<string, MediaEntry>;
}

export interface ResponsiveVariantResult {
  dataUrl: string;
  bytes: number;
  width: number;
  height: number;
  mimeType: string;
}

export interface ResponsiveVariantsBundle {
  mobile: ResponsiveVariantResult;
  tablet: ResponsiveVariantResult;
  desktop: ResponsiveVariantResult;
}

export function mediaRegistryId(group: MediaGroup, key: string): string {
  return `${group}:${key}`;
}

let cachedManifest: MediaManifest = { version: 0, entries: {} };
let manifestLoaded = false;
let inflightPromise: Promise<MediaManifest> | null = null;
const listeners = new Set<() => void>();

function emitManifestChange() {
  listeners.forEach((fn) => fn());
}

export async function loadMediaManifest(force = false): Promise<MediaManifest> {
  if (manifestLoaded && !force) return cachedManifest;
  if (inflightPromise && !force) return inflightPromise;

  inflightPromise = fetch("/api/media/manifest", { cache: "no-cache" })
    .then(async (res) => {
      if (!res.ok) return cachedManifest;
      const data = await res.json();
      if (data && typeof data.entries === "object") {
        cachedManifest = {
          version: Number(data.version || Date.now()),
          entries: data.entries as Record<string, MediaEntry>,
        };
        manifestLoaded = true;
        emitManifestChange();
      }
      return cachedManifest;
    })
    .catch(() => cachedManifest)
    .finally(() => {
      inflightPromise = null;
    });

  return inflightPromise;
}

export function upsertMediaEntryLocal(group: MediaGroup, key: string, entry: MediaEntry | null) {
  const id = mediaRegistryId(group, key);
  const nextEntries = { ...cachedManifest.entries };
  if (entry) {
    nextEntries[id] = entry;
  } else {
    delete nextEntries[id];
  }
  cachedManifest = {
    version: Date.now(),
    entries: nextEntries,
  };
  manifestLoaded = true;
  emitManifestChange();
}

export function useMediaManifest(): MediaManifest {
  const [, setTick] = useState(0);

  useEffect(() => {
    const onChange = () => setTick((n) => n + 1);
    listeners.add(onChange);
    if (!manifestLoaded) {
      void loadMediaManifest();
    }
    return () => {
      listeners.delete(onChange);
    };
  }, []);

  return cachedManifest;
}

export function useMediaEntry(group: MediaGroup, key: string): MediaEntry | null {
  const manifest = useMediaManifest();
  return manifest.entries[mediaRegistryId(group, key)] ?? null;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx < 0) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.round((base64.length * 3) / 4);
}

function loadImageElementFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("فایل تصویر قابل خواندن نیست."));
    };
    img.src = url;
  });
}

function resizeToVariant(
  img: HTMLImageElement,
  maxWidth: number,
  quality: number
): ResponsiveVariantResult {
  const srcW = img.naturalWidth || img.width || 1;
  const srcH = img.naturalHeight || img.height || 1;
  const ratio = srcW > maxWidth ? maxWidth / srcW : 1;
  const targetW = Math.max(1, Math.round(srcW * ratio));
  const targetH = Math.max(1, Math.round(srcH * ratio));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("مرورگر امکان فشرده‌سازی تصویر را ندارد.");
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, targetW, targetH);

  let dataUrl = canvas.toDataURL("image/webp", quality);
  let mimeType = "image/webp";
  // Safari fallback if browser cannot encode WebP
  if (!dataUrl.startsWith("data:image/webp")) {
    dataUrl = canvas.toDataURL("image/jpeg", quality);
    mimeType = "image/jpeg";
  }

  return {
    dataUrl,
    bytes: estimateDataUrlBytes(dataUrl),
    width: targetW,
    height: targetH,
    mimeType,
  };
}

/**
 * Generates 3 lightweight responsive WebP variants directly in the browser:
 * - mobile: max 480px wide (q=0.76)
 * - tablet: max 768px wide (q=0.79)
 * - desktop: max 1200px wide (q=0.82)
 */
export async function generateResponsiveWebpVariants(
  file: File
): Promise<ResponsiveVariantsBundle> {
  if (!file.type.startsWith("image/")) {
    throw new Error("لطفاً فقط فایل تصویری (JPG، PNG یا WebP) انتخاب کنید.");
  }
  const img = await loadImageElementFromFile(file);
  return {
    mobile: resizeToVariant(img, 480, 0.76),
    tablet: resizeToVariant(img, 768, 0.79),
    desktop: resizeToVariant(img, 1200, 0.82),
  };
}

export function formatBytesKb(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes)) return "—";
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(bytes >= 100 * 1024 ? 0 : 1)} KB`;
}
