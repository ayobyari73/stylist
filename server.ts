import "dotenv/config";
import crypto from "crypto";
import express from "express";
import fs from "fs";
import path from "path";
import zlib from "zlib";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import {
  buildJsonLdGraph,
  DEFAULT_SOCIAL_IMAGE_PATH,
  getSeoRouteByPath,
  normalizePathname,
  PUBLIC_SITEMAP_ROUTES,
  SEO_FOOTER_GUIDE_LINKS,
  SEO_FOOTER_SHAPE_LINKS,
  SEO_LASTMOD,
  SITE_LOCALE,
  SITE_NAME,
} from "./src/data/seoRoutes.ts";
import { STYLEPEDIA_PORTRAIT_SYSTEM_INSTRUCTION } from "./src/data/aiPortraitPrompts.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-helium",
  "gemini-4-hydrogen",
] as const;
const DAILY_QUOTA_COOLDOWN_MS = 10 * 60_000;
const OVERLOAD_COOLDOWN_MS = 25_000;
const PRIMARY_TIMEOUT_MS = 13_000;
const FALLBACK_TIMEOUT_MS = 8_500;
const TOTAL_FALLBACK_DEADLINE_MS = 28_000;
const modelCooldownUntil = new Map<string, number>();
const modelConsecutive503 = new Map<string, number>();

const MEDIAPIPE_TASK_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

let cachedLandmarkerTask: Buffer | null = null;

interface AiDiagnosticEvent {
  timestamp: string;
  model: string;
  ok: boolean;
  status: number;
  code: string;
  elapsedMs: number;
  message: string;
}

const MAX_AI_DIAGNOSTIC_EVENTS = 15;
const recentAiEvents: AiDiagnosticEvent[] = [];

function sanitizeSecretText(input: string): string {
  return input
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, "[REDACTED_KEY]")
    .replace(/(key=)[^&\s"']+/gi, "$1[REDACTED]")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, 220);
}

function recordAiDiagnostic(event: Omit<AiDiagnosticEvent, "timestamp">) {
  recentAiEvents.unshift({
    ...event,
    timestamp: new Date().toISOString(),
    message: sanitizeSecretText(event.message),
  });
  if (recentAiEvents.length > MAX_AI_DIAGNOSTIC_EVENTS) {
    recentAiEvents.length = MAX_AI_DIAGNOSTIC_EVENTS;
  }
}

interface SavedLeadEntry {
  id: string;
  createdAt: string;
  phone: string;
  name: string;
  age: number | null;
  gender: "male" | "female" | "child" | "unknown";
  faceShape: string;
  confidence: number | null;
  source: "scan" | "manual";
}

interface SavedFeedbackEntry {
  id: string;
  createdAt: string;
  rating: number | null;
  message: string;
  name: string;
  phone: string;
  faceShape: string;
  telegramStatus?: "sent" | "failed" | "not_configured";
  telegramError?: string;
}

const DATA_DIR = path.resolve(__dirname, "data");
const LEADS_FILE = path.join(DATA_DIR, "leads.json");
const FEEDBACK_FILE = path.join(DATA_DIR, "feedback.json");

const SHAPE_LABELS_FA: Record<string, string> = {
  oval: "بیضی",
  round: "گرد",
  square: "مربعی",
  oblong: "کشیده",
  heart: "قلبی",
  diamond: "لوزی",
  triangle: "مثلثی",
};

function getTelegramConfig(): { configured: boolean; token: string; channelId: string } {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim() || "";
  const channelId = process.env.TELEGRAM_CHANNEL_ID?.trim() || "";
  return {
    configured: Boolean(token && channelId),
    token,
    channelId,
  };
}

function formatTelegramFeedbackText(entry: SavedFeedbackEntry): string {
  const stars = entry.rating ? `${"⭐".repeat(entry.rating)} (${entry.rating}/5)` : "بدون امتیاز";
  const shapeLabel = SHAPE_LABELS_FA[entry.faceShape] || "نامشخص";
  const lines = [
    "💬 بازخورد جدید در رخ‌سنج",
    `👤 نام: ${entry.name || "کاربر"}`,
    entry.phone ? `📞 تماس: ${entry.phone}` : null,
    `🪪 فرم صورت: ${shapeLabel}`,
    `⭐️ امتیاز: ${stars}`,
    "",
    entry.message || "(بدون متن)",
    "",
    `🕒 ${new Date(entry.createdAt).toLocaleString("fa-IR")}`,
    `#${entry.id}`,
  ].filter((l): l is string => l !== null);
  return lines.join("\n");
}

async function sendFeedbackToTelegram(
  entry: SavedFeedbackEntry
): Promise<{ status: "sent" | "failed" | "not_configured"; error?: string }> {
  const cfg = getTelegramConfig();
  if (!cfg.configured) {
    return { status: "not_configured" };
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6500);
  try {
    const response = await fetch(`https://api.telegram.org/bot${cfg.token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: cfg.channelId,
        text: formatTelegramFeedbackText(entry),
        disable_web_page_preview: true,
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      return {
        status: "failed",
        error: sanitizeSecretText(errBody || `HTTP ${response.status}`).slice(0, 180),
      };
    }
    return { status: "sent" };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "خطای اتصال به تلگرام";
    return { status: "failed", error: sanitizeSecretText(msg).slice(0, 180) };
  } finally {
    clearTimeout(timeout);
  }
}

function loadJsonArrayFile<T>(filePath: string): T[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function saveJsonArrayFile<T>(filePath: string, data: T[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.warn("Could not persist data file:", filePath, err);
  }
}

const savedLeads: SavedLeadEntry[] = loadJsonArrayFile<SavedLeadEntry>(LEADS_FILE);
const savedFeedback: SavedFeedbackEntry[] = loadJsonArrayFile<SavedFeedbackEntry>(FEEDBACK_FILE);

type MediaGroupKey = "glasses" | "beard" | "hair" | "banner";
const VALID_MEDIA_GROUPS = new Set<MediaGroupKey>(["glasses", "beard", "hair", "banner"]);
const SAFE_MEDIA_KEY_RE = /^[a-z0-9_-]{1,64}$/;
const MEDIA_DIR = path.join(DATA_DIR, "media");
const MEDIA_MANIFEST_FILE = path.join(DATA_DIR, "media-manifest.json");
const MAX_MEDIA_VARIANT_BYTES = 1_500_000;

interface MediaManifestEntry {
  mobile: string;
  tablet: string;
  desktop: string;
  mobileBytes: number;
  tabletBytes: number;
  desktopBytes: number;
  updatedAt: string;
  mimeType: string;
}

interface MediaManifestStore {
  version: number;
  entries: Record<string, MediaManifestEntry>;
}

function loadMediaManifestStore(): MediaManifestStore {
  try {
    if (!fs.existsSync(MEDIA_MANIFEST_FILE)) {
      return { version: Date.now(), entries: {} };
    }
    const raw = fs.readFileSync(MEDIA_MANIFEST_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.entries === "object" && parsed.entries !== null) {
      return {
        version: Number(parsed.version || Date.now()),
        entries: parsed.entries as Record<string, MediaManifestEntry>,
      };
    }
  } catch {
    // Fallback to empty manifest
  }
  return { version: Date.now(), entries: {} };
}

function saveMediaManifestStore(store: MediaManifestStore): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(MEDIA_MANIFEST_FILE, JSON.stringify(store, null, 2), "utf8");
  } catch (err) {
    console.warn("Could not persist media manifest:", err);
  }
}

function parseMediaDataUrl(
  dataUrl: unknown
): { buffer: Buffer; ext: "webp" | "jpg" | "png"; mimeType: string } | null {
  if (typeof dataUrl !== "string") return null;
  const match = dataUrl.match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const mimeType = match[1];
  const ext: "webp" | "jpg" | "png" =
    mimeType === "image/webp" ? "webp" : mimeType === "image/png" ? "png" : "jpg";
  const buffer = Buffer.from(match[2], "base64");
  if (!buffer.length || buffer.length > MAX_MEDIA_VARIANT_BYTES) return null;
  return { buffer, ext, mimeType };
}

const mediaManifest: MediaManifestStore = loadMediaManifestStore();
const publicPostRateMap = new Map<string, { count: number; resetAt: number }>();

function checkPublicPostLimit(key: string, maxPerTenMin = 20): boolean {
  const now = Date.now();
  const entry = publicPostRateMap.get(key);
  if (!entry || entry.resetAt < now) {
    publicPostRateMap.set(key, { count: 1, resetAt: now + 10 * 60_000 });
    return true;
  }
  if (entry.count >= maxPerTenMin) return false;
  entry.count += 1;
  return true;
}

function normalizeServerPhone(input: string): string {
  const latin = input
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[\s\-().]/g, "");
  if (latin.startsWith("+98")) return `0${latin.slice(3)}`;
  if (latin.startsWith("0098")) return `0${latin.slice(4)}`;
  if (latin.startsWith("98") && latin.length === 12) return `0${latin.slice(2)}`;
  if (latin.startsWith("9") && latin.length === 10) return `0${latin}`;
  return latin;
}

function getGeminiBaseUrlInfo(): {
  status: "unset" | "valid" | "invalid";
  url?: string;
} {
  const raw = (process.env.GEMINI_BASE_URL ?? "")
    .trim()
    .replace(/^['"]|['"]$/g, "")
    .trim();
  if (!raw) return { status: "unset" };
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return { status: "invalid" };
    }
    return { status: "valid", url: parsed.toString().replace(/\/+$/, "") };
  } catch {
    return { status: "invalid" };
  }
}

let hasWarnedInvalidBaseUrl = false;

function getNormalizedGeminiBaseUrl(): string | undefined {
  const info = getGeminiBaseUrlInfo();
  return info.status === "valid" ? info.url : undefined;
}

function createGeminiClient() {
  const apiKey = (process.env.GEMINI_API_KEY ?? "")
    .trim()
    .replace(/^['"]|['"]$/g, "")
    .trim();
  if (!apiKey) {
    throw new Error("MISSING_API_KEY");
  }
  const baseInfo = getGeminiBaseUrlInfo();
  if (baseInfo.status === "invalid" && !hasWarnedInvalidBaseUrl) {
    hasWarnedInvalidBaseUrl = true;
    console.warn(
      "Ignoring invalid GEMINI_BASE_URL (must be a valid http(s) URL); falling back to default Gemini endpoint."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      ...(baseInfo.status === "valid" && baseInfo.url ? { baseUrl: baseInfo.url } : {}),
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function isTransientError(err: unknown): boolean {
  const status =
    typeof err === "object" && err !== null && "status" in err
      ? Number((err as { status?: number }).status)
      : 0;
  const message = err instanceof Error ? err.message : String(err);
  const isTimeout =
    err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");

  return (
    isTimeout ||
    status === 503 ||
    status === 502 ||
    status === 504 ||
    status === 500 ||
    status === 429 ||
    /503|502|504|UNAVAILABLE|high demand|overloaded|DEADLINE_EXCEEDED|fetch failed|ECONNRESET|ETIMEDOUT/i.test(
      message
    )
  );
}

function isDailyQuotaError(err: unknown): boolean {
  const rawMessage = err instanceof Error ? err.message : String(err);
  return /per day|free_tier_requests|daily/i.test(rawMessage);
}

function buildModelAttemptSequence(): string[] {
  const now = Date.now();
  const healthy = FALLBACK_MODELS.filter((m) => (modelCooldownUntil.get(m) ?? 0) <= now);

  // If primary is healthy, try it twice before falling back to avoid wasting scarce daily quota on secondary models
  if (healthy.includes(PRIMARY_MODEL)) {
    const secondary = healthy.find((m) => m !== PRIMARY_MODEL);
    return secondary ? [PRIMARY_MODEL, PRIMARY_MODEL, secondary] : [PRIMARY_MODEL, PRIMARY_MODEL];
  }

  // If primary is briefly cooling down, try healthy backups first and fall back to primary once if all backups are cooling
  if (healthy.length > 0) {
    return healthy.slice(0, 2);
  }
  return [PRIMARY_MODEL];
}

async function callWithFallback<T>(
  fn: (model: string, signal: AbortSignal) => Promise<T>
): Promise<T> {
  const sequence = buildModelAttemptSequence();
  const deadline = Date.now() + TOTAL_FALLBACK_DEADLINE_MS;
  let lastError: unknown;

  for (let i = 0; i < sequence.length; i++) {
    const remainingMs = deadline - Date.now();
    if (remainingMs < 3_000) {
      break;
    }
    const model = sequence[i];
    const cap = model === PRIMARY_MODEL ? PRIMARY_TIMEOUT_MS : FALLBACK_TIMEOUT_MS;
    const attemptTimeout = Math.min(cap, remainingMs);
    const attemptStart = Date.now();
    try {
      const signal = AbortSignal.timeout(attemptTimeout);
      const result = await fn(model, signal);
      modelCooldownUntil.delete(model);
      modelConsecutive503.delete(model);
      recordAiDiagnostic({
        model,
        ok: true,
        status: 200,
        code: "OK",
        elapsedMs: Date.now() - attemptStart,
        message: "پاسخ موفق",
      });
      return result;
    } catch (err: unknown) {
      lastError = err;
      const classified = classifyGeminiError(err);
      const dailyQuota = isDailyQuotaError(err);
      recordAiDiagnostic({
        model,
        ok: false,
        status: classified.httpStatus,
        code: dailyQuota ? "DAILY_QUOTA" : classified.code,
        elapsedMs: Date.now() - attemptStart,
        message: err instanceof Error ? err.message : String(err),
      });
      if (dailyQuota) {
        modelCooldownUntil.set(model, Date.now() + DAILY_QUOTA_COOLDOWN_MS);
        // Continue trying another model if one exists in sequence
        if (i === sequence.length - 1) throw err;
        continue;
      }
      if (classified.code === "OVERLOADED" || classified.code === "RATE_LIMIT") {
        const streak = (modelConsecutive503.get(model) ?? 0) + 1;
        modelConsecutive503.set(model, streak);
        // Avoid poisoning the primary model on a single transient 503 spike
        if (model !== PRIMARY_MODEL || streak >= 3) {
          modelCooldownUntil.set(model, Date.now() + OVERLOAD_COOLDOWN_MS);
        }
      }
      if (!classified.retryable || i === sequence.length - 1) {
        throw err;
      }
      const jitter = Math.floor(Math.random() * 200);
      const delayMs = Math.min(700 + i * 500 + jitter, Math.max(0, deadline - Date.now() - 3_000));
      if (delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  throw lastError;
}

function classifyGeminiError(err: unknown): {
  httpStatus: number;
  code: string;
  retryable: boolean;
  error: string;
} {
  const status =
    typeof err === "object" && err !== null && "status" in err
      ? Number((err as { status?: number }).status)
      : 0;
  const rawMessage = err instanceof Error ? err.message : String(err);
  const msg = rawMessage.toLowerCase();

  if (rawMessage === "INVALID_GEMINI_BASE_URL" || msg.includes("invalid url")) {
    return {
      httpStatus: 500,
      code: "CONFIG",
      retryable: false,
      error:
        "مقدار متغیر GEMINI_BASE_URL یک آدرس اینترنتی معتبر (شروع با https://) نیست. اگر از پروکسی استفاده نمی‌کنید این متغیر را خالی یا حذف کنید.",
    };
  }

  if (
    rawMessage === "MISSING_API_KEY" ||
    msg.includes("api_key_invalid") ||
    msg.includes("api key not valid") ||
    msg.includes("invalid api key")
  ) {
    return {
      httpStatus: 503,
      code: "CONFIG",
      retryable: false,
      error:
        "کلید سرویس هوش مصنوعی (GEMINI_API_KEY) در متغیرهای محیطی سرور تنظیم یا معتبر نیست.",
    };
  }

  if (
    msg.includes("user location is not supported") ||
    msg.includes("failed_precondition") && msg.includes("location")
  ) {
    return {
      httpStatus: 403,
      code: "REGION_BLOCKED",
      retryable: false,
      error:
        "موقعیت جغرافیایی سرور (IP) توسط سرویس Gemini پشتیبانی نمی‌شود. سرور باید از خارج منطقه محدود یا از طریق GEMINI_BASE_URL (پروکسی) متصل شود.",
    };
  }

  if (status === 403 || msg.includes("permission_denied")) {
    return {
      httpStatus: 403,
      code: "CONFIG",
      retryable: false,
      error:
        "کلید GEMINI_API_KEY دسترسی لازم برای استفاده از این مدل را ندارد یا محدود شده است.",
    };
  }

  if (status === 404 || msg.includes("not_found") || msg.includes("is not found for api version")) {
    return {
      httpStatus: 502,
      code: "MODEL_NOT_FOUND",
      retryable: false,
      error:
        "مدل هوش مصنوعی درخواست‌شده در این نسخه یا با این کلید در دسترس نیست.",
    };
  }

  if (status === 429 || msg.includes("resource_exhausted") || msg.includes("quota")) {
    const isDaily = isDailyQuotaError(err);
    return {
      httpStatus: 429,
      code: isDaily ? "DAILY_QUOTA" : "RATE_LIMIT",
      retryable: !isDaily,
      error: isDaily
        ? "سهمیه روزانه کلید رایگان Gemini برای امروز تمام شده است. برای تحلیل هوشمند بدون محدودیت، یک کلید دارای Billing (پلن پولی) در تنظیمات سرور قرار دهید."
        : "سهمیه یا محدودیت تعداد درخواست کلید Gemini موقتاً پر شده است؛ تحلیل دقیق هندسی چهره شما آماده است.",
    };
  }

  if (
    /fetch failed|econnrefused|enotfound|econnreset|etimedout|certificate|tls|ssl|socket hang up/i.test(
      rawMessage
    )
  ) {
    return {
      httpStatus: 502,
      code: "NETWORK_ERROR",
      retryable: true,
      error:
        "سرور نتوانست به سرویس Gemini متصل شود (خطای شبکه یا محدودیت خروجی سرور). در صورت نیاز متغیر GEMINI_BASE_URL را روی سرور تنظیم کنید.",
    };
  }

  if (isTransientError(err)) {
    return {
      httpStatus: 503,
      code: "OVERLOADED",
      retryable: true,
      error: "سرویس تحلیل هوشمند موقتاً شلوغ است؛ اما تحلیل دقیق هندسی چهره شما آماده است.",
    };
  }

  return {
    httpStatus: 500,
    code: "INTERNAL",
    retryable: false,
    error: `خطا در تحلیل هوشمند تصویر (${status || "API"}). جزئیات فنی در پنل ادمین ثبت شد.`,
  };
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(unfenced) as Record<string, unknown>;
  } catch {
    const start = unfenced.indexOf("{");
    const end = unfenced.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(unfenced.slice(start, end + 1)) as Record<string, unknown>;
    }
    throw new Error("INVALID_JSON_RESPONSE");
  }
}

function sanitizeAnalysisPayload(raw: Record<string, unknown>): Record<string, unknown> {
  const validShapeSet = new Set<string>(VALID_SHAPES);
  const validBeardSet = new Set<string>(VALID_BEARD_KEYS);
  const validFrameSet = new Set<string>(VALID_FRAME_KEYS);
  const validUsageSet = new Set(["طبی", "آفتابی", "طبی و آفتابی"]);

  const primaryRaw = typeof raw.primaryShape === "string" ? raw.primaryShape.toLowerCase() : "oval";
  const primaryShape = validShapeSet.has(primaryRaw) ? primaryRaw : "oval";

  const secondaryRaw = typeof raw.secondaryShape === "string" ? raw.secondaryShape.toLowerCase() : "none";
  const secondaryShape =
    secondaryRaw === "none" || validShapeSet.has(secondaryRaw) ? secondaryRaw : "none";

  const clampPct = (v: unknown, fallback = 75) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(0, Math.min(100, Math.round(n)));
  };

  const incomingScores = Array.isArray(raw.shapeScores) ? raw.shapeScores : [];
  const scoreMap = new Map<string, number>();
  for (const entry of incomingScores) {
    if (entry && typeof entry === "object") {
      const s = String((entry as { shape?: unknown }).shape ?? "").toLowerCase();
      if (validShapeSet.has(s)) {
        scoreMap.set(s, clampPct((entry as { score?: unknown }).score, 30));
      }
    }
  }
  const shapeScores = VALID_SHAPES.map((shape) => ({
    shape,
    score: scoreMap.get(shape) ?? (shape === primaryShape ? clampPct(raw.confidence, 78) : 25),
  }));

  const rawBeard = (raw.beardGuide && typeof raw.beardGuide === "object"
    ? raw.beardGuide
    : {}) as Record<string, unknown>;
  const recommendedBeards = (Array.isArray(rawBeard.recommendedBeards)
    ? rawBeard.recommendedBeards
    : []
  )
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .slice(0, 4)
    .map((item) => {
      const key = typeof item.styleKey === "string" ? item.styleKey.trim() : "";
      return {
        name: String(item.name ?? "ته‌ریش مرتب"),
        styleKey: validBeardSet.has(key) ? key : "short_boxed",
        matchPercent: clampPct(item.matchPercent, 80),
        whyItWorks: String(item.whyItWorks ?? ""),
        trimSpec: String(item.trimSpec ?? ""),
        cheekAndNeckLine: String(item.cheekAndNeckLine ?? ""),
      };
    });

  const rawGlasses = (raw.glassesGuide && typeof raw.glassesGuide === "object"
    ? raw.glassesGuide
    : {}) as Record<string, unknown>;
  const recommendedFrames = (Array.isArray(rawGlasses.recommendedFrames)
    ? rawGlasses.recommendedFrames
    : []
  )
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .slice(0, 4)
    .map((item) => {
      const key = typeof item.frameKey === "string" ? item.frameKey.trim() : "";
      const usage = typeof item.usageType === "string" ? item.usageType.trim() : "";
      return {
        name: String(item.name ?? "فریم مستطیلی کلاسیک"),
        frameKey: validFrameSet.has(key) ? key : "rectangular",
        matchPercent: clampPct(item.matchPercent, 80),
        usageType: validUsageSet.has(usage) ? usage : "طبی و آفتابی",
        whyItWorks: String(item.whyItWorks ?? ""),
        sizeAndBridgeTip: String(item.sizeAndBridgeTip ?? ""),
      };
    });

  const strArray = (v: unknown) =>
    Array.isArray(v) ? v.map((x) => String(x ?? "").trim()).filter(Boolean) : [];
  const rawStyling = (raw.styling && typeof raw.styling === "object"
    ? raw.styling
    : {}) as Record<string, unknown>;

  return {
    primaryShape,
    secondaryShape,
    confidence: clampPct(raw.confidence, 78),
    shapeScores,
    hairlineObserved: String(raw.hairlineObserved ?? ""),
    summary: String(raw.summary ?? ""),
    keyTraits: (Array.isArray(raw.keyTraits) ? raw.keyTraits : [])
      .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === "object"))
      .map((t) => ({
        label: String(t.label ?? ""),
        detail: String(t.detail ?? ""),
      }))
      .filter((t) => t.label || t.detail),
    styling: {
      hairstylesGood: strArray(rawStyling.hairstylesGood),
      hairstylesAvoid: strArray(rawStyling.hairstylesAvoid),
      glasses: strArray(rawStyling.glasses),
      groomingOrMakeup: strArray(rawStyling.groomingOrMakeup),
      necklines: strArray(rawStyling.necklines),
    },
    beardGuide: {
      recommendedBeards,
      avoidBeards: (Array.isArray(rawBeard.avoidBeards) ? rawBeard.avoidBeards : [])
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
        .map((x) => ({ name: String(x.name ?? ""), reason: String(x.reason ?? "") })),
      barberSummary: String(rawBeard.barberSummary ?? ""),
    },
    glassesGuide: {
      recommendedFrames,
      avoidFrames: (Array.isArray(rawGlasses.avoidFrames) ? rawGlasses.avoidFrames : [])
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
        .map((x) => ({ name: String(x.name ?? ""), reason: String(x.reason ?? "") })),
      opticianSummary: String(rawGlasses.opticianSummary ?? ""),
    },
    ...(raw.structuredTraits && typeof raw.structuredTraits === "object"
      ? {
          structuredTraits: (() => {
            const st = raw.structuredTraits as Record<string, unknown>;
            const pick = <T extends string>(val: unknown, allowed: readonly T[]): T | undefined =>
              typeof val === "string" && (allowed as readonly string[]).includes(val)
                ? (val as T)
                : undefined;
            return {
              foreheadHeight: pick(st.foreheadHeight, ["short", "balanced", "tall"] as const),
              observedHairTexture: pick(st.observedHairTexture, [
                "spiky_1c",
                "straight_1ab",
                "wavy_2",
                "loose_curl_3a",
                "tight_curl_3bc",
                "coily_4",
                "unknown",
              ] as const),
              hairDensity: pick(st.hairDensity, ["low", "medium", "high"] as const),
              browWidth: pick(st.browWidth, ["thin", "medium", "thick"] as const),
              templeRecession: pick(st.templeRecession, ["none", "mild", "noticeable"] as const),
              beardPattern: pick(st.beardPattern, [
                "full_even",
                "patchy_cheeks",
                "unconnected",
                "sparse",
                "none",
              ] as const),
              ...(typeof st.naturalStrengthFa === "string" && st.naturalStrengthFa.trim()
                ? { naturalStrengthFa: st.naturalStrengthFa.trim() }
                : {}),
            };
          })(),
        }
      : {}),
    photoQualityNote: String(raw.photoQualityNote ?? ""),
  };
}

const VALID_SHAPES = ["oval", "round", "square", "oblong", "heart", "diamond", "triangle"] as const;
const VALID_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const VALID_PREFS = new Set(["neutral", "female", "male"]);
const VALID_BEARD_KEYS = [
  "clean_shaven",
  "light_stubble",
  "heavy_stubble",
  "short_boxed",
  "fade_boxed",
  "corporate_full",
  "ducktail",
  "imperial_full",
  "garibaldi",
  "verdi",
  "balbo",
  "van_dyke",
  "full_goatee",
  "petite_goatee",
  "anchor",
  "chin_strap",
  "chevron_mustache",
  "mutton_chops",
] as const;
const VALID_FRAME_KEYS = [
  "rectangular",
  "half_rim_rect",
  "wayfarer",
  "d_frame",
  "horn_rimmed",
  "browline",
  "club_round",
  "aviator",
  "navigator",
  "round_classic",
  "panto",
  "oval_slim",
  "cat_eye",
  "butterfly",
  "geometric_hex",
  "oversized_square",
  "shield_sport",
  "rimless",
] as const;

const ADMIN_SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString("hex");
const ADMIN_TOKEN_TTL_MS = 4 * 60 * 60 * 1000;
const MAX_SERVER_LOGS = 1000;
const VALID_LOG_CATEGORIES = new Set(["navigation", "scroll", "interaction", "camera", "history", "pwa"]);
const VALID_LOG_SECTIONS = new Set([
  "اسکن دوربین",
  "نتیجه تحلیل",
  "راهنمای عینک",
  "مدل‌های ریش",
  "اطلس و تاریخچه",
]);

interface ServerBehaviorLog {
  id: string;
  clientSessionId: string;
  installDeviceId?: string;
  timestamp: string;
  timeFormatted: string;
  category: "navigation" | "scroll" | "interaction" | "camera" | "history" | "pwa";
  section: string;
  action: string;
  details: string;
  scrollY: number;
  scrollPercent: number;
  viewport: string;
}

const serverBehaviorLogs: ServerBehaviorLog[] = [];
const installedPwaDevices = new Set<string>();
const revokedAdminTokens = new Set<string>();
const adminLoginAttempts = new Map<string, { count: number; resetAt: number }>();

let claimedAdminCredential: { salt: string; hash: string } | null = null;

function isEnvPasscodeConfigured(): boolean {
  return typeof process.env.ADMIN_PASSCODE === "string" && process.env.ADMIN_PASSCODE.trim().length > 0;
}

function isAdminConfigured(): boolean {
  return isEnvPasscodeConfigured() || claimedAdminCredential !== null;
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPasscodeScrypt(passcode: string, saltHex: string): Buffer {
  return crypto.scryptSync(passcode, Buffer.from(saltHex, "hex"), 64);
}

function verifyAdminPasscode(inputPasscode: string): boolean {
  if (isEnvPasscodeConfigured()) {
    return timingSafeTextEqual(inputPasscode, process.env.ADMIN_PASSCODE!.trim());
  }
  if (!claimedAdminCredential) {
    return false;
  }
  const derived = hashPasscodeScrypt(inputPasscode, claimedAdminCredential.salt);
  const stored = Buffer.from(claimedAdminCredential.hash, "hex");
  return derived.length === stored.length && crypto.timingSafeEqual(derived, stored);
}

function createAdminBearerToken(): string {
  const payload = {
    role: "admin",
    jti: crypto.randomBytes(12).toString("hex"),
    exp: Date.now() + ADMIN_TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", ADMIN_SESSION_SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyAdminBearerToken(authHeader: string | undefined): { valid: boolean; jti?: string } {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return { valid: false };
  }
  const token = authHeader.slice(7).trim();
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", ADMIN_SESSION_SECRET)
    .update(encoded)
    .digest("base64url");
  if (!timingSafeTextEqual(sig, expectedSig)) {
    return { valid: false };
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as {
      role?: string;
      jti?: string;
      exp?: number;
    };
    if (
      payload.role !== "admin" ||
      typeof payload.jti !== "string" ||
      typeof payload.exp !== "number" ||
      payload.exp < Date.now() ||
      revokedAdminTokens.has(payload.jti)
    ) {
      return { valid: false };
    }
    return { valid: true, jti: payload.jti };
  } catch {
    return { valid: false };
  }
}

function getClientIpKey(req: express.Request): string {
  const fwd = req.headers["x-forwarded-for"];
  const ip = Array.isArray(fwd) ? fwd[0] : typeof fwd === "string" ? fwd.split(",")[0] : req.ip;
  return (ip || "unknown").trim();
}

function checkLoginRateLimit(ipKey: string): boolean {
  const now = Date.now();
  const entry = adminLoginAttempts.get(ipKey);
  if (!entry || entry.resetAt < now) {
    return true;
  }
  return entry.count < 10;
}

function recordFailedLoginAttempt(ipKey: string): void {
  const now = Date.now();
  const entry = adminLoginAttempts.get(ipKey);
  if (!entry || entry.resetAt < now) {
    adminLoginAttempts.set(ipKey, { count: 1, resetAt: now + 10 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

function clearLoginAttempts(ipKey: string): void {
  adminLoginAttempts.delete(ipKey);
}

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });
  app.use(express.json({ limit: "6mb" }));

  // Serve MediaPipe WASM files locally from node_modules with cached gzip compression
  // (reduces ~14.7 MB raw WASM down to ~4.2 MB to prevent mid-stream browser aborts)
  const wasmDir = path.resolve(__dirname, "node_modules/@mediapipe/tasks-vision/wasm");
  const wasmCache = new Map<string, { raw: Buffer; gzip: Buffer; etag: string }>();
  if (fs.existsSync(wasmDir)) {
    app.get("/mediapipe-wasm/:file", (req, res, next) => {
      const safeName = path.basename(req.params.file || "");
      if (!safeName.endsWith(".wasm")) {
        next();
        return;
      }
      const fullPath = path.join(wasmDir, safeName);
      if (!fullPath.startsWith(wasmDir) || !fs.existsSync(fullPath)) {
        res.status(404).end();
        return;
      }
      try {
        let entry = wasmCache.get(safeName);
        if (!entry) {
          const raw = fs.readFileSync(fullPath);
          const gzip = zlib.gzipSync(raw, { level: 6 });
          const etag = `"${crypto.createHash("sha256").update(raw).digest("hex").slice(0, 16)}"`;
          entry = { raw, gzip, etag };
          wasmCache.set(safeName, entry);
        }

        res.setHeader("Content-Type", "application/wasm");
        res.setHeader("Cache-Control", "public, max-age=604800, immutable");
        res.setHeader("ETag", entry.etag);
        res.setHeader("Vary", "Accept-Encoding");

        if (req.headers["if-none-match"] === entry.etag) {
          res.status(304).end();
          return;
        }

        const acceptsGzip = /\bgzip\b/i.test(String(req.headers["accept-encoding"] ?? ""));
        if (acceptsGzip) {
          res.setHeader("Content-Encoding", "gzip");
          res.setHeader("Content-Length", String(entry.gzip.length));
          res.send(entry.gzip);
          return;
        }

        res.setHeader("Content-Length", String(entry.raw.length));
        res.send(entry.raw);
      } catch (err) {
        console.error("Failed to serve MediaPipe WASM asset:", err);
        res.status(500).end();
      }
    });

    app.use(
      "/mediapipe-wasm",
      express.static(wasmDir, {
        maxAge: "7d",
        immutable: true,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(".wasm")) {
            res.setHeader("Content-Type", "application/wasm");
          }
        },
      })
    );
  }

  // Cached proxy for MediaPipe FaceLandmarker float16 task file
  let cachedLandmarkerTaskGzip: Buffer | null = null;
  let cachedLandmarkerTaskEtag: string | null = null;
  app.get("/api/models/face_landmarker.task", async (req, res) => {
    try {
      if (!cachedLandmarkerTask) {
        const upstream = await fetch(MEDIAPIPE_TASK_URL);
        if (!upstream.ok) {
          res.status(502).json({ error: "خطا در دریافت مدل تشخیص نقاط چهره." });
          return;
        }
        const arrayBuffer = await upstream.arrayBuffer();
        cachedLandmarkerTask = Buffer.from(arrayBuffer);
        cachedLandmarkerTaskGzip = zlib.gzipSync(cachedLandmarkerTask, { level: 6 });
        cachedLandmarkerTaskEtag = `"${crypto
          .createHash("sha256")
          .update(cachedLandmarkerTask)
          .digest("hex")
          .slice(0, 16)}"`;
      }
      res.setHeader("Content-Type", "application/octet-stream");
      res.setHeader("Cache-Control", "public, max-age=604800, immutable");
      res.setHeader("Vary", "Accept-Encoding");
      if (cachedLandmarkerTaskEtag) {
        res.setHeader("ETag", cachedLandmarkerTaskEtag);
        if (req.headers["if-none-match"] === cachedLandmarkerTaskEtag) {
          res.status(304).end();
          return;
        }
      }
      const acceptsGzip = /\bgzip\b/i.test(String(req.headers["accept-encoding"] ?? ""));
      if (acceptsGzip && cachedLandmarkerTaskGzip) {
        res.setHeader("Content-Encoding", "gzip");
        res.setHeader("Content-Length", String(cachedLandmarkerTaskGzip.length));
        res.send(cachedLandmarkerTaskGzip);
        return;
      }
      res.setHeader("Content-Length", String(cachedLandmarkerTask.length));
      res.send(cachedLandmarkerTask);
    } catch (error) {
      console.error("Failed to fetch face_landmarker.task:", error);
      res.status(502).json({ error: "امکان بارگذاری مدل ردیابی چهره وجود ندارد." });
    }
  });

  // High-precision hybrid facial shape analysis endpoint
  app.post("/api/analyze-face", async (req, res) => {
    try {
      const { imageBase64, mimeType, metrics, stylePreference, userProfile } = req.body ?? {};

      if (typeof imageBase64 !== "string" || imageBase64.length < 100 || imageBase64.length > 5_500_000) {
        res.status(400).json({ error: "تصویر ارسال‌شده نامعتبر یا بیش از حد بزرگ است." });
        return;
      }

      const safeMime =
        typeof mimeType === "string" && VALID_MIMES.has(mimeType)
          ? mimeType
          : "image/jpeg";
      const safeName =
        typeof userProfile?.name === "string"
          ? userProfile.name.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, 40)
          : "";
      const safeAge =
        typeof userProfile?.age === "number" && Number.isFinite(userProfile.age) && userProfile.age >= 2 && userProfile.age <= 110
          ? Math.round(userProfile.age)
          : null;
      const safeGender =
        userProfile?.gender === "male" || userProfile?.gender === "female"
          ? userProfile.gender
          : null;
      const isChild = safeAge !== null && safeAge < 14;

      const safePref =
        safeGender ??
        (typeof stylePreference === "string" && VALID_PREFS.has(stylePreference)
          ? stylePreference
          : "neutral");

      const ai = createGeminiClient();

      const metricsContext =
        metrics && typeof metrics === "object"
          ? `
اندازه‌گیری‌های هندسی سه‌بعدی (استخراج‌شده از ۴۷۸ نقطه لندمارک صورت):
- نسبت طول صورت به عرض گونه: ${Number(metrics.lengthToWidthRatio ?? 0).toFixed(2)}
- نسبت عرض پیشانی به گونه: ${Number(metrics.foreheadToCheekRatio ?? 0).toFixed(2)}
- نسبت عرض فک به گونه: ${Number(metrics.jawToCheekRatio ?? 0).toFixed(2)}
- نسبت فک به پیشانی: ${Number(metrics.jawToForeheadRatio ?? 0).toFixed(2)}
- شاخص باریک‌شدن چانه: ${Number(metrics.chinTaperRatio ?? 0).toFixed(2)}
- زاویه فک: ${Number(metrics.jawAngleDeg ?? 0).toFixed(1)}°
- پروفایل عرض‌ها (پیشانی/گونه/فک/چانه): ${Math.round(metrics.widthProfile?.forehead ?? 0)} / ${Math.round(metrics.widthProfile?.cheekbones ?? 0)} / ${Math.round(metrics.widthProfile?.jawline ?? 0)} / ${Math.round(metrics.widthProfile?.chin ?? 0)}
- زاویه سر: افقی ${Number(metrics.pose?.yawDeg ?? 0).toFixed(1)}°، کجی ${Number(metrics.pose?.rollDeg ?? 0).toFixed(1)}°`
          : "اندازه‌گیری‌های لندمارک در دسترس نیست؛ لطفاً تحلیل را کاملاً دقیق از روی تصویر چهره انجام دهید.";

      const declaredHairTexture =
        typeof req.body?.hairTexture === "string" && req.body.hairTexture.trim()
          ? req.body.hairTexture.trim()
          : "";
      const profileContext =
        safeName || safeAge !== null || safeGender || declaredHairTexture
          ? `\nمشخصات اعلام‌شده کاربر: ${safeName ? `نام: ${safeName}، ` : ""}${safeAge !== null ? `سن: ${safeAge} سال` : ""}${isChild ? " (کودک/نوجوان زیر ۱۴ سال)" : ""}، مخاطب: ${safeGender === "female" ? "خانم" : safeGender === "male" ? "آقا" : "عمومی"}${declaredHairTexture ? `، جنس موی اعلام‌شده: ${declaredHairTexture}` : ""}.`
          : "";

      const prefLabel = isChild
        ? "پیشنهادهای مخصوص کودک (فریم عینک سبک، ایمن و سایز کوچک ۴۰ تا ۴۶ میلی‌متر، مدل موی ساده و مناسب سن کودک — به‌هیچ‌وجه ریش یا آرایش/کانتورینگ پیشنهاد ندهید)"
        : safePref === "male"
          ? "پیشنهادهای استایل مردانه (مدل مو، فرم ریش و سبیل، عینک، یقه لباس)"
          : safePref === "female"
            ? "پیشنهادهای استایل زنانه (مدل مو، ابرو و گوشواره، عینک، یقه لباس — به‌هیچ‌وجه ریش پیشنهاد ندهید)"
            : "پیشنهادهای استایل عمومی (مدل مو، عینک، تعادل‌بخشی بصری، یقه لباس)";

      const systemInstruction = `شما متخصص برجسته آنتروپومتری چهره، طراحی استایل و انتخاب فریم عینک هستید.
وظیفه شما تشخیص دقیق فرم صورت کاربر از میان ۷ فرم استاندارد زیر و ارائه خروجی JSON کوتاه، دقیق و کاربردی به فارسی روان است:
1. oval (بیضی): طول ~۱.۳۵ تا ۱.۵۵ برابر عرض، گونه کمی پهن‌تر از پیشانی و فک، فک نرم.
2. round (گرد): نسبت طول به عرض ~۱.۰ تا ۱.۲۵، گونه پهن‌ترین، زوایای نرم و چانه گرد.
3. square (مربعی): نسبت ~۱.۰۵ تا ۱.۳۰، پیشانی و گونه و فک هم‌عرض، زاویه فک تیز و مشخص.
4. oblong (مستطیلی / کشیده): نسبت طول به عرض > ۱.۵۲، عرض‌های نزدیک و متوازی.
5. heart (قلبی): پیشانی پهن‌تر، فک به‌تدریج باریک‌شونده تا چانه ظریف/نوک‌تیز.
6. diamond (لوزی / الماسی): گونه‌ها به‌طور محسوس پهن‌ترین بخش، پیشانی و فک باریک‌تر.
7. triangle (گلابی / مثلثی): فک پهن‌ترین بخش صورت و پیشانی باریک‌تر.

قوانین دقت و ایجاز:
- خط رویش واقعی مو، برجستگی استخوان گونه، بافت فک و زاویه سر را با اعداد لندمارک تلفیق کنید.
- برای هر ۷ فرم امتیاز شباهت ۰ تا ۱۰۰ بدهید به‌طوری که primaryShape بالاترین امتیاز را داشته باشد.
- متن‌ها را کوتاه، صمیمی، دقیق و علمی بنویسید (بدون انگلیسی به جز شناسه‌ها).${profileContext}
- بخش styling مطابق ترجیح کاربر: ${prefLabel}.
- بخش beardGuide: فقط برای آقایان بزرگسال مدل ریش دقیق با styleKey معتبر از بین [${VALID_BEARD_KEYS.join(", ")}] بنویسید؛ برای خانم‌ها و کودکان آرایه‌ها را خالی بگذارید.
- بخش glassesGuide: دقیقاً ۳ فریم برتر (usageType یکی از «طبی»، «آفتابی»، «طبی و آفتابی») با frameKey معتبر از بین [${VALID_FRAME_KEYS.join(", ")}]، دلیل دقیق یک‌جمله‌ای و نکته سایز عدسی/پل بینی، ۲ فریم نامناسب، و یک جمله کوتاه برای عینک‌سازی.`;

      const response = await callWithFallback((model, abortSignal) =>
        ai.models.generateContent({
          model,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: safeMime,
                  data: imageBase64,
                },
              },
              {
                text: `فرم صورت این تصویر را تحلیل کنید و خروجی JSON را برگردانید.\n${metricsContext}`,
              },
            ],
          },
          config: {
            abortSignal,
            systemInstruction,
            thinkingConfig: {
              thinkingLevel:
                model === "gemini-4-hydrogen" ? ThinkingLevel.LOW : ThinkingLevel.MINIMAL,
            },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                primaryShape: { type: Type.STRING, enum: [...VALID_SHAPES] },
                secondaryShape: { type: Type.STRING, enum: [...VALID_SHAPES, "none"] },
                confidence: { type: Type.INTEGER },
                shapeScores: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      shape: { type: Type.STRING },
                      score: { type: Type.INTEGER },
                    },
                    required: ["shape", "score"],
                  },
                },
                hairlineObserved: { type: Type.STRING },
                summary: { type: Type.STRING },
                keyTraits: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      detail: { type: Type.STRING },
                    },
                    required: ["label", "detail"],
                  },
                },
                styling: {
                  type: Type.OBJECT,
                  properties: {
                    hairstylesGood: { type: Type.ARRAY, items: { type: Type.STRING } },
                    hairstylesAvoid: { type: Type.ARRAY, items: { type: Type.STRING } },
                    glasses: { type: Type.ARRAY, items: { type: Type.STRING } },
                    groomingOrMakeup: { type: Type.ARRAY, items: { type: Type.STRING } },
                    necklines: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: [
                    "hairstylesGood",
                    "hairstylesAvoid",
                    "glasses",
                    "groomingOrMakeup",
                    "necklines",
                  ],
                },
                beardGuide: {
                  type: Type.OBJECT,
                  properties: {
                    recommendedBeards: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING },
                          styleKey: { type: Type.STRING },
                          matchPercent: { type: Type.INTEGER },
                          whyItWorks: { type: Type.STRING },
                          trimSpec: { type: Type.STRING },
                          cheekAndNeckLine: { type: Type.STRING },
                        },
                        required: [
                          "name",
                          "styleKey",
                          "matchPercent",
                          "whyItWorks",
                          "trimSpec",
                          "cheekAndNeckLine",
                        ],
                      },
                    },
                    avoidBeards: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING },
                          reason: { type: Type.STRING },
                        },
                        required: ["name", "reason"],
                      },
                    },
                    barberSummary: { type: Type.STRING },
                  },
                  required: ["recommendedBeards", "avoidBeards", "barberSummary"],
                },
                glassesGuide: {
                  type: Type.OBJECT,
                  properties: {
                    recommendedFrames: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING },
                          frameKey: { type: Type.STRING },
                          matchPercent: { type: Type.INTEGER },
                          usageType: { type: Type.STRING },
                          whyItWorks: { type: Type.STRING },
                          sizeAndBridgeTip: { type: Type.STRING },
                        },
                        required: [
                          "name",
                          "frameKey",
                          "matchPercent",
                          "usageType",
                          "whyItWorks",
                          "sizeAndBridgeTip",
                        ],
                      },
                    },
                    avoidFrames: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING },
                          reason: { type: Type.STRING },
                        },
                        required: ["name", "reason"],
                      },
                    },
                    opticianSummary: { type: Type.STRING },
                  },
                  required: ["recommendedFrames", "avoidFrames", "opticianSummary"],
                },
                structuredTraits: {
                  type: Type.OBJECT,
                  properties: {
                    foreheadHeight: { type: Type.STRING, enum: ["short", "balanced", "tall"] },
                    observedHairTexture: {
                      type: Type.STRING,
                      enum: [
                        "spiky_1c",
                        "straight_1ab",
                        "wavy_2",
                        "loose_curl_3a",
                        "tight_curl_3bc",
                        "coily_4",
                        "unknown",
                      ],
                    },
                    hairDensity: { type: Type.STRING, enum: ["low", "medium", "high"] },
                    browWidth: { type: Type.STRING, enum: ["thin", "medium", "thick"] },
                    templeRecession: { type: Type.STRING, enum: ["none", "mild", "noticeable"] },
                    beardPattern: {
                      type: Type.STRING,
                      enum: ["full_even", "patchy_cheeks", "unconnected", "sparse", "none"],
                    },
                    naturalStrengthFa: { type: Type.STRING },
                  },
                },
                photoQualityNote: { type: Type.STRING },
              },
              required: [
                "primaryShape",
                "secondaryShape",
                "confidence",
                "shapeScores",
                "hairlineObserved",
                "summary",
                "keyTraits",
                "styling",
                "beardGuide",
                "glassesGuide",
                "photoQualityNote",
              ],
            },
          },
        })
      );

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        res.status(502).json({ error: "پاسخ معتبری از سرویس تحلیل دریافت نشد." });
        return;
      }

      const parsed = sanitizeAnalysisPayload(extractJsonObject(rawText));
      res.json({ analysis: parsed });
    } catch (err: unknown) {
      const classified = classifyGeminiError(err);
      const rawMsg = err instanceof Error ? err.message : String(err);
      console.error(
        `Face analysis API error [${classified.code}/${classified.httpStatus}]:`,
        sanitizeSecretText(rawMsg)
      );
      res.status(classified.httpStatus).json({
        error: classified.error,
        retryable: classified.retryable,
        code: classified.code,
      });
    }
  });

  // Public non-secret health check for deployments
  app.get("/api/health", (_req, res) => {
    const baseInfo = getGeminiBaseUrlInfo();
    res.json({
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      customBaseUrl: baseInfo.status === "valid",
      customBaseUrlStatus: baseInfo.status,
      primaryModel: PRIMARY_MODEL,
    });
  });

  // Public ingestion endpoint for client user-behavior telemetry (write-only; reading is strictly admin-only)
  app.post("/api/behavior-logs", (req, res) => {
    const body = req.body;
    if (!body || typeof body !== "object") {
      res.status(400).json({ error: "داده نامعتبر است." });
      return;
    }
    const category = String(body.category ?? "");
    if (!VALID_LOG_CATEGORIES.has(category)) {
      res.status(400).json({ error: "دسته‌بندی نامعتبر است." });
      return;
    }

    const cleanStr = (val: unknown, maxLen: number) =>
      typeof val === "string" ? val.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, maxLen) : "";

    const section = cleanStr(body.section, 48);
    if (!VALID_LOG_SECTIONS.has(section)) {
      res.status(400).json({ error: "بخش نامعتبر است." });
      return;
    }

    const clientSessionId = cleanStr(body.clientSessionId, 48);
    if (!/^usr_[a-z0-9]{4,24}$/i.test(clientSessionId)) {
      res.status(400).json({ error: "شناسه نشست نامعتبر است." });
      return;
    }

    const action = cleanStr(body.action, 120);
    if (!action) {
      res.status(400).json({ error: "عنوان رویداد الزامی است." });
      return;
    }

    let installDeviceId: string | undefined;
    if (category === "pwa") {
      installDeviceId = cleanStr(body.installDeviceId, 48);
      if (!/^pwa_[a-z0-9]{4,32}$/i.test(installDeviceId)) {
        res.status(400).json({ error: "شناسه نصب دستگاه نامعتبر است." });
        return;
      }
      if (installedPwaDevices.has(installDeviceId)) {
        res.status(204).end();
        return;
      }
      installedPwaDevices.add(installDeviceId);
    }

    const entry: ServerBehaviorLog = {
      id: cleanStr(body.id, 64) || `srv_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
      clientSessionId,
      ...(installDeviceId ? { installDeviceId } : {}),
      timestamp: cleanStr(body.timestamp, 40) || new Date().toISOString(),
      timeFormatted: cleanStr(body.timeFormatted, 20) || new Date().toISOString().slice(11, 23),
      category: category as ServerBehaviorLog["category"],
      section,
      action,
      details: cleanStr(body.details, 220),
      scrollY: Math.max(0, Math.min(100_000, Number(body.scrollY) || 0)),
      scrollPercent: Math.max(0, Math.min(100, Number(body.scrollPercent) || 0)),
      viewport: cleanStr(body.viewport, 24) || "—",
    };

    serverBehaviorLogs.unshift(entry);
    if (serverBehaviorLogs.length > MAX_SERVER_LOGS) {
      serverBehaviorLogs.length = MAX_SERVER_LOGS;
    }
    res.status(204).end();
  });

  // Admin auth status check
  app.get("/api/admin/status", (req, res) => {
    const auth = verifyAdminBearerToken(req.headers.authorization);
    res.json({
      configured: isAdminConfigured(),
      envManaged: isEnvPasscodeConfigured(),
      authenticated: auth.valid,
    });
  });

  // One-time atomic first-run admin passcode setup (locks once claimed or when ADMIN_PASSCODE env is set)
  app.post("/api/admin/setup", (req, res) => {
    if (isAdminConfigured()) {
      res.status(409).json({
        error: "رمز ادمین قبلاً تنظیم شده است. لطفاً با رمز ادمین وارد شوید.",
      });
      return;
    }
    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode.trim() : "";
    if (passcode.length < 6 || passcode.length > 128) {
      res.status(400).json({
        error: "رمز عبور ادمین باید حداقل ۶ کاراکتر باشد.",
      });
      return;
    }
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = hashPasscodeScrypt(passcode, salt).toString("hex");
    claimedAdminCredential = { salt, hash };

    const token = createAdminBearerToken();
    res.json({ token });
  });

  // Admin sign-in endpoint with constant-time verification & brute-force rate limit
  app.post("/api/admin/login", (req, res) => {
    const ipKey = getClientIpKey(req);
    if (!checkLoginRateLimit(ipKey)) {
      res.status(429).json({
        error: "تعداد تلاش‌های ناموفق بیش از حد مجاز بوده است. لطفاً چند دقیقه بعد دوباره تلاش کنید.",
      });
      return;
    }

    if (!isAdminConfigured()) {
      res.status(409).json({
        error: "ابتدا باید رمز عبور اولیه ادمین تنظیم شود.",
      });
      return;
    }

    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode.trim() : "";
    if (!passcode || !verifyAdminPasscode(passcode)) {
      recordFailedLoginAttempt(ipKey);
      res.status(401).json({ error: "رمز عبور ادمین نادرست است." });
      return;
    }

    clearLoginAttempts(ipKey);
    const token = createAdminBearerToken();
    res.json({ token });
  });

  // Admin sign-out & token revocation
  app.post("/api/admin/logout", (req, res) => {
    const auth = verifyAdminBearerToken(req.headers.authorization);
    if (auth.valid && auth.jti) {
      revokedAdminTokens.add(auth.jti);
    }
    res.status(204).end();
  });

  // Public endpoint to save user's result with their phone number (persisted to disk)
  app.post("/api/leads", (req, res) => {
    const ipKey = `lead:${getClientIpKey(req)}`;
    if (!checkPublicPostLimit(ipKey, 25)) {
      res.status(429).json({ error: "درخواست‌های شما بیش از حد مجاز بوده است. کمی بعد دوباره تلاش کنید." });
      return;
    }

    const rawPhone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
    const phone = normalizeServerPhone(rawPhone);
    if (!/^09\d{9}$/.test(phone) && !/^\+?\d{8,15}$/.test(phone)) {
      res.status(400).json({ error: "لطفاً یک شماره تلفن معتبر وارد کنید (مثال: ۰۹۱۲۳۴۵۶۷۸۹)." });
      return;
    }

    const name =
      typeof req.body?.name === "string"
        ? sanitizeSecretText(req.body.name).slice(0, 60)
        : "";
    const ageNum =
      typeof req.body?.age === "number" && Number.isFinite(req.body.age) && req.body.age >= 2 && req.body.age <= 110
        ? Math.round(req.body.age)
        : null;
    const rawGender = typeof req.body?.gender === "string" ? req.body.gender : "";
    const gender: SavedLeadEntry["gender"] =
      ageNum !== null && ageNum < 14
        ? "child"
        : rawGender === "male" || rawGender === "female"
          ? rawGender
          : "unknown";
    const faceShape =
      typeof req.body?.faceShape === "string" && (VALID_SHAPES as readonly string[]).includes(req.body.faceShape)
        ? req.body.faceShape
        : "unknown";
    const confidence =
      typeof req.body?.confidence === "number" && Number.isFinite(req.body.confidence)
        ? Math.max(0, Math.min(100, Math.round(req.body.confidence)))
        : null;
    const source: "scan" | "manual" =
      req.body?.source === "manual" || req.body?.source === "quick_shape" ? "manual" : "scan";

    // Deduplicate same phone + same shape within recent entries by updating cleanly
    const existingIdx = savedLeads.findIndex((l) => l.phone === phone);
    const entry: SavedLeadEntry = {
      id: existingIdx >= 0 ? savedLeads[existingIdx].id : `lead_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
      createdAt: new Date().toISOString(),
      phone,
      name: name || (existingIdx >= 0 ? savedLeads[existingIdx].name : ""),
      age: ageNum ?? (existingIdx >= 0 ? savedLeads[existingIdx].age : null),
      gender: gender !== "unknown" ? gender : existingIdx >= 0 ? savedLeads[existingIdx].gender : "unknown",
      faceShape: faceShape !== "unknown" ? faceShape : existingIdx >= 0 ? savedLeads[existingIdx].faceShape : "unknown",
      confidence,
      source,
    };

    if (existingIdx >= 0) {
      savedLeads.splice(existingIdx, 1);
    }
    savedLeads.unshift(entry);
    if (savedLeads.length > 5000) savedLeads.length = 5000;
    saveJsonArrayFile(LEADS_FILE, savedLeads);

    res.json({ ok: true, lead: entry });
  });

  // Public endpoint to save user feedback & suggestions (persisted to disk + auto-posted to Telegram when configured)
  app.post("/api/feedback", async (req, res) => {
    const ipKey = `fb:${getClientIpKey(req)}`;
    if (!checkPublicPostLimit(ipKey, 15)) {
      res.status(429).json({ error: "تعداد ارسال نظر بیش از حد مجاز است. لطفاً کمی بعد تلاش کنید." });
      return;
    }

    const message =
      typeof req.body?.message === "string"
        ? req.body.message.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, 800)
        : "";
    const rating =
      typeof req.body?.rating === "number" && Number.isFinite(req.body.rating) && req.body.rating >= 1 && req.body.rating <= 5
        ? Math.round(req.body.rating)
        : null;

    if (!message && rating === null) {
      res.status(400).json({ error: "لطفاً امتیاز یا متن نظر خود را وارد کنید." });
      return;
    }

    const entry: SavedFeedbackEntry = {
      id: `fb_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
      createdAt: new Date().toISOString(),
      rating,
      message,
      name: typeof req.body?.name === "string" ? sanitizeSecretText(req.body.name).slice(0, 60) : "",
      phone: typeof req.body?.phone === "string" ? normalizeServerPhone(req.body.phone).slice(0, 20) : "",
      faceShape:
        typeof req.body?.faceShape === "string" && (VALID_SHAPES as readonly string[]).includes(req.body.faceShape)
          ? req.body.faceShape
          : "unknown",
      telegramStatus: "not_configured",
    };

    const tgResult = await sendFeedbackToTelegram(entry);
    entry.telegramStatus = tgResult.status;
    if (tgResult.error) {
      entry.telegramError = tgResult.error;
    }

    savedFeedback.unshift(entry);
    if (savedFeedback.length > 2000) savedFeedback.length = 2000;
    saveJsonArrayFile(FEEDBACK_FILE, savedFeedback);

    res.json({ ok: true, id: entry.id, telegramStatus: entry.telegramStatus });
  });

  // Strictly admin-protected behavior logs endpoint
  app.get("/api/admin/logs", (req, res) => {
    const auth = verifyAdminBearerToken(req.headers.authorization);
    if (!auth.valid) {
      res.status(401).json({ error: "دسترسی غیرمجاز؛ فقط ادمین مجاز به مشاهده لاگ‌ها است." });
      return;
    }
    res.json({
      logs: serverBehaviorLogs,
      total: serverBehaviorLogs.length,
      mobileInstallCount: installedPwaDevices.size,
      leadCount: savedLeads.length,
      feedbackCount: savedFeedback.length,
      aiStatus: {
        configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
        customBaseUrl: getGeminiBaseUrlInfo().status === "valid",
        customBaseUrlStatus: getGeminiBaseUrlInfo().status,
        primaryModel: PRIMARY_MODEL,
        fallbackModels: [...FALLBACK_MODELS],
        recentEvents: recentAiEvents,
      },
      telegramStatus: {
        configured: getTelegramConfig().configured,
        channelId: getTelegramConfig().channelId || null,
      },
    });
  });

  // Strictly admin-protected leads & feedback endpoint
  app.get("/api/admin/leads", (req, res) => {
    const auth = verifyAdminBearerToken(req.headers.authorization);
    if (!auth.valid) {
      res.status(401).json({ error: "دسترسی غیرمجاز؛ فقط ادمین مجاز به مشاهده شماره‌ها است." });
      return;
    }
    const tg = getTelegramConfig();
    res.json({
      leads: savedLeads,
      feedback: savedFeedback,
      telegramStatus: {
        configured: tg.configured,
        channelId: tg.channelId || null,
      },
    });
  });

  app.delete("/api/admin/leads/:id", (req, res) => {
    const auth = verifyAdminBearerToken(req.headers.authorization);
    if (!auth.valid) {
      res.status(401).json({ error: "دسترسی غیرمجاز." });
      return;
    }
    const targetId = String(req.params.id || "");
    const idx = savedLeads.findIndex((item) => item.id === targetId);
    if (idx >= 0) {
      savedLeads.splice(idx, 1);
      saveJsonArrayFile(LEADS_FILE, savedLeads);
    }
    res.json({ ok: true });
  });

  app.delete("/api/admin/feedback/:id", (req, res) => {
    const auth = verifyAdminBearerToken(req.headers.authorization);
    if (!auth.valid) {
      res.status(401).json({ error: "دسترسی غیرمجاز." });
      return;
    }
    const targetId = String(req.params.id || "");
    const idx = savedFeedback.findIndex((item) => item.id === targetId);
    if (idx >= 0) {
      savedFeedback.splice(idx, 1);
      saveJsonArrayFile(FEEDBACK_FILE, savedFeedback);
    }
    res.json({ ok: true });
  });

  app.post("/api/admin/feedback/:id/resend", async (req, res) => {
    const auth = verifyAdminBearerToken(req.headers.authorization);
    if (!auth.valid) {
      res.status(401).json({ error: "دسترسی غیرمجاز." });
      return;
    }
    const targetId = String(req.params.id || "");
    const item = savedFeedback.find((entry) => entry.id === targetId);
    if (!item) {
      res.status(404).json({ error: "بازخورد پیدا نشد." });
      return;
    }
    const result = await sendFeedbackToTelegram(item);
    item.telegramStatus = result.status;
    item.telegramError = result.error;
    saveJsonArrayFile(FEEDBACK_FILE, savedFeedback);
    res.json({ ok: result.status === "sent", item });
  });

  // Strictly admin-protected log purge endpoint
  app.delete("/api/admin/logs", (req, res) => {
    const auth = verifyAdminBearerToken(req.headers.authorization);
    if (!auth.valid) {
      res.status(401).json({ error: "دسترسی غیرمجاز؛ فقط ادمین مجاز به پاک‌سازی لاگ‌ها است." });
      return;
    }
    serverBehaviorLogs.length = 0;
    installedPwaDevices.clear();
    res.json({ cleared: true });
  });

  // Public lightweight media manifest endpoint (always fresh for live admin edits)
  app.get("/api/media/manifest", (_req, res) => {
    res.setHeader("Cache-Control", "no-cache");
    res.json(mediaManifest);
  });

  // Public immutable responsive media serving endpoint
  app.get("/api/media/:group/:key/:file", (req, res) => {
    const group = String(req.params.group || "") as MediaGroupKey;
    const key = String(req.params.key || "");
    const file = String(req.params.file || "");
    if (
      !VALID_MEDIA_GROUPS.has(group) ||
      !SAFE_MEDIA_KEY_RE.test(key) ||
      !/^(mobile|tablet|desktop)\.(webp|jpg|png)$/.test(file)
    ) {
      res.status(400).end();
      return;
    }
    const targetPath = path.join(MEDIA_DIR, group, key, file);
    if (!fs.existsSync(targetPath)) {
      res.status(404).end();
      return;
    }
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.sendFile(targetPath);
  });

  // Strictly admin-protected responsive media upload (3 WebP/JPG variants)
  app.post("/api/admin/media", (req, res) => {
    const auth = verifyAdminBearerToken(req.headers.authorization);
    if (!auth.valid) {
      res.status(401).json({ error: "دسترسی غیرمجاز؛ فقط ادمین مجاز به تغییر عکس‌ها است." });
      return;
    }
    const group = String(req.body?.group || "") as MediaGroupKey;
    const key = String(req.body?.key || "");
    if (!VALID_MEDIA_GROUPS.has(group) || !SAFE_MEDIA_KEY_RE.test(key)) {
      res.status(400).json({ error: "شناسه عکس یا دسته‌بندی نامعتبر است." });
      return;
    }
    const mobile = parseMediaDataUrl(req.body?.mobileDataUrl);
    const tablet = parseMediaDataUrl(req.body?.tabletDataUrl);
    const desktop = parseMediaDataUrl(req.body?.desktopDataUrl);
    if (!mobile || !tablet || !desktop) {
      res.status(400).json({ error: "فرمت یا حجم نسخه‌های تصویر نامعتبر است (حداکثر ۱.۵ مگابایت)." });
      return;
    }

    try {
      const slotDir = path.join(MEDIA_DIR, group, key);
      fs.mkdirSync(slotDir, { recursive: true });
      // Remove stale old extensions if format switched
      for (const existing of fs.readdirSync(slotDir)) {
        if (/^(mobile|tablet|desktop)\.(webp|jpg|png)$/.test(existing)) {
          fs.unlinkSync(path.join(slotDir, existing));
        }
      }

      const mFile = `mobile.${mobile.ext}`;
      const tFile = `tablet.${tablet.ext}`;
      const dFile = `desktop.${desktop.ext}`;
      fs.writeFileSync(path.join(slotDir, mFile), mobile.buffer);
      fs.writeFileSync(path.join(slotDir, tFile), tablet.buffer);
      fs.writeFileSync(path.join(slotDir, dFile), desktop.buffer);

      const v = Date.now();
      const entry: MediaManifestEntry = {
        mobile: `/api/media/${group}/${key}/${mFile}?v=${v}`,
        tablet: `/api/media/${group}/${key}/${tFile}?v=${v}`,
        desktop: `/api/media/${group}/${key}/${dFile}?v=${v}`,
        mobileBytes: mobile.buffer.length,
        tabletBytes: tablet.buffer.length,
        desktopBytes: desktop.buffer.length,
        updatedAt: new Date(v).toISOString(),
        mimeType: mobile.mimeType,
      };
      mediaManifest.version = v;
      mediaManifest.entries[`${group}:${key}`] = entry;
      saveMediaManifestStore(mediaManifest);

      res.json({ ok: true, entry });
    } catch (err) {
      console.warn("Could not save media variants:", err);
      res.status(500).json({ error: "خطا در ذخیره‌سازی تصویر روی سرور." });
    }
  });

  // Strictly admin-protected reset-to-default endpoint
  app.delete("/api/admin/media/:group/:key", (req, res) => {
    const auth = verifyAdminBearerToken(req.headers.authorization);
    if (!auth.valid) {
      res.status(401).json({ error: "دسترسی غیرمجاز." });
      return;
    }
    const group = String(req.params.group || "") as MediaGroupKey;
    const key = String(req.params.key || "");
    if (!VALID_MEDIA_GROUPS.has(group) || !SAFE_MEDIA_KEY_RE.test(key)) {
      res.status(400).json({ error: "شناسه نامعتبر است." });
      return;
    }
    try {
      const slotDir = path.join(MEDIA_DIR, group, key);
      if (fs.existsSync(slotDir)) {
        fs.rmSync(slotDir, { recursive: true, force: true });
      }
      delete mediaManifest.entries[`${group}:${key}`];
      mediaManifest.version = Date.now();
      saveMediaManifestStore(mediaManifest);
      res.json({ ok: true });
    } catch (err) {
      console.warn("Could not delete media entry:", err);
      res.status(500).json({ error: "خطا در حذف تصویر." });
    }
  });

  // Public rate-limited AI portrait editing endpoint (Stylepedia recommendations -> Gemini Image)
  app.post("/api/generate-portrait", async (req, res) => {
    const ipKey = `portrait:${getClientIpKey(req)}`;
    if (!checkPublicPostLimit(ipKey, 10)) {
      res.status(429).json({
        error: "تعداد درخواست ساخت تصویر در ۱۰ دقیقه اخیر زیاد بوده است. لطفاً کمی بعد دوباره تلاش کنید.",
      });
      return;
    }

    const imageDataUrl = typeof req.body?.imageDataUrl === "string" ? req.body.imageDataUrl.trim() : "";
    const parsedImg = parseMediaDataUrl(imageDataUrl);
    if (!parsedImg) {
      res.status(400).json({ error: "عکس مرجع نامعتبر است. لطفاً یک تصویر JPG، PNG یا WebP معتبر بفرستید." });
      return;
    }

    const gender = req.body?.gender === "female" ? "female" : "male";
    const isChild = Boolean(req.body?.isChild);
    const rawPrompt =
      typeof req.body?.prompt === "string"
        ? req.body.prompt.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, 2200)
        : "";
    if (rawPrompt.length < 10) {
      res.status(400).json({ error: "متن پرامپت استایل کافی نیست." });
      return;
    }

    // Defensive rule: never send a Facial Hair / Beard line for women or children under 14
    const safePrompt =
      gender === "female" || isChild
        ? rawPrompt
            .split("\n")
            .filter((line: string) => !/^\s*-\s*facial\s*hair\s*\/?\s*beard/i.test(line))
            .join("\n")
        : rawPrompt;

    let ai: ReturnType<typeof createGeminiClient>;
    try {
      ai = createGeminiClient();
    } catch {
      res.status(503).json({
        error:
          "کلید GEMINI_API_KEY روی سرور تنظیم نشده است. می‌توانید فعلاً پرامپت آماده را کپی کرده و در Google AI Studio تست کنید.",
      });
      return;
    }

    const envModel = (process.env.GEMINI_IMAGE_MODEL ?? "").trim();
    const candidates = Array.from(
      new Set([envModel, "gemini-3.1-flash-image", "gemini-2.5-flash-image"].filter(Boolean))
    );

    const base64Data = parsedImg.buffer.toString("base64");
    let lastErrorMessage = "";

    for (const model of candidates) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 45_000);
      try {
        const response = await ai.models.generateContent({
          model,
          contents: [
            {
              inlineData: {
                mimeType: parsedImg.mimeType,
                data: base64Data,
              },
            },
            { text: safePrompt },
          ],
          config: {
            systemInstruction: STYLEPEDIA_PORTRAIT_SYSTEM_INSTRUCTION,
            responseModalities: ["IMAGE", "TEXT"],
            abortSignal: controller.signal,
          },
        });

        const parts = response.candidates?.[0]?.content?.parts ?? [];
        const imgPart = parts.find(
          (p) => p && typeof p === "object" && "inlineData" in p && p.inlineData?.data
        );
        if (imgPart && imgPart.inlineData?.data) {
          const outMime = imgPart.inlineData.mimeType || "image/png";
          res.json({
            ok: true,
            modelUsed: model,
            imageDataUrl: `data:${outMime};base64,${imgPart.inlineData.data}`,
          });
          return;
        }
        lastErrorMessage = `مدل ${model} خروجی تصویری برنگرداند.`;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        lastErrorMessage = sanitizeSecretText(msg).slice(0, 200);
        console.warn(`Portrait generation failed on ${model}:`, lastErrorMessage);
      } finally {
        clearTimeout(timeout);
      }
    }

    res.status(502).json({
      error: `ساخت تصویر روی این کلید API انجام نشد (${lastErrorMessage || "خطای نامشخص"}). می‌توانید با دکمه «کپی User Prompt» خروجی را مستقیم در Google AI Studio بسازید.`,
    });
  });

  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const resolveBaseUrl = (req: express.Request): string => {
    const envUrl = (process.env.APP_URL ?? "").trim().replace(/^['"]|['"]$/g, "").replace(/\/+$/, "");
    if (envUrl) {
      try {
        const parsed = new URL(envUrl);
        if (parsed.protocol === "https:" || parsed.protocol === "http:") {
          return parsed.origin;
        }
      } catch {
        // Fallback to request origin
      }
    }
    const rawProto = String(req.headers["x-forwarded-proto"] ?? req.protocol ?? "https")
      .split(",")[0]
      .trim()
      .toLowerCase();
    const proto = rawProto === "http" ? "http" : "https";
    const rawHost = String(req.headers["x-forwarded-host"] ?? req.headers.host ?? `localhost:${PORT}`)
      .split(",")[0]
      .trim();
    const safeHost = /^[a-zA-Z0-9.:-]+$/.test(rawHost) ? rawHost : `localhost:${PORT}`;
    return `${proto}://${safeHost}`;
  };

  const isHtmlPageRequest = (req: express.Request): boolean => {
    if (req.method !== "GET" && req.method !== "HEAD") return false;
    const p = req.path;
    if (
      p.startsWith("/api/") ||
      p.startsWith("/mediapipe-wasm/") ||
      p.startsWith("/@") ||
      p.startsWith("/src/") ||
      p.startsWith("/node_modules/") ||
      p.startsWith("/assets/")
    ) {
      return false;
    }
    if (path.extname(p)) return false;
    return true;
  };

  const injectSeoIntoHtml = (template: string, req: express.Request): string => {
    const baseUrl = resolveBaseUrl(req);
    const pathname = normalizePathname(req.path);
    const route = getSeoRouteByPath(pathname);
    const isUnknownPath = pathname !== "/" && route.path === "/";
    const canonicalUrl = `${baseUrl}${isUnknownPath ? "/" : route.path}`;
    const imageUrl = `${baseUrl}${DEFAULT_SOCIAL_IMAGE_PATH}`;
    const robots = route.noindex || isUnknownPath ? "noindex, follow" : "index, follow";
    const jsonLdItems = buildJsonLdGraph(route, baseUrl);
    const jsonLdScript =
      jsonLdItems.length > 0
        ? jsonLdItems
            .map(
              (obj) =>
                `<script type="application/ld+json">${JSON.stringify(obj).replace(
                  /</g,
                  "\\u003c"
                )}</script>`
            )
            .join("\n    ")
        : "";

    const seoHeadBlock = `<!--SEO_HEAD_START-->
    <title>${escapeHtml(route.title)}</title>
    <meta name="description" content="${escapeHtml(route.description)}" />
    <meta name="robots" content="${robots}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />
    <meta property="og:locale" content="${SITE_LOCALE}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:title" content="${escapeHtml(route.title)}" />
    <meta property="og:description" content="${escapeHtml(route.description)}" />
    <meta property="og:image" content="${escapeHtml(imageUrl)}" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="${escapeHtml(route.title)}" />
    <meta name="twitter:description" content="${escapeHtml(route.description)}" />
    <meta name="twitter:image" content="${escapeHtml(imageUrl)}" />
    ${jsonLdScript}
    <!--SEO_HEAD_END-->`;

    const faqHtml = route.faq
      .map((item) => `<h3>${escapeHtml(item.q)}</h3><p>${escapeHtml(item.a)}</p>`)
      .join("");
    const navLinksHtml = [...SEO_FOOTER_GUIDE_LINKS, ...SEO_FOOTER_SHAPE_LINKS]
      .map((l) => `<a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a>`)
      .join(" · ");

    const noscriptBlock = `<!--SEO_NOSCRIPT_START-->
    <noscript>
      <main>
        <h1>${escapeHtml(route.h1)}</h1>
        <p>${escapeHtml(route.intro)}</p>
        ${faqHtml}
        <nav>${navLinksHtml}</nav>
      </main>
    </noscript>
    <!--SEO_NOSCRIPT_END-->`;

    return template
      .replace(/<!--SEO_HEAD_START-->[\s\S]*?<!--SEO_HEAD_END-->/, seoHeadBlock)
      .replace(/<!--SEO_NOSCRIPT_START-->[\s\S]*?<!--SEO_NOSCRIPT_END-->/, noscriptBlock);
  };

  // Dynamic robots.txt & sitemap.xml reflecting current deployment origin (or APP_URL)
  app.get("/robots.txt", (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(
      [
        "User-agent: *",
        "Allow: /",
        "Disallow: /api/",
        "Disallow: /admin",
        "Disallow: /history",
        "Disallow: /report",
        "Disallow: /mediapipe-wasm/",
        "",
        `Sitemap: ${baseUrl}/sitemap.xml`,
      ].join("\n")
    );
  });

  app.get("/sitemap.xml", (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    const urlsXml = PUBLIC_SITEMAP_ROUTES.map(
      (route) => `  <url>
    <loc>${escapeHtml(`${baseUrl}${route.path}`)}</loc>
    <lastmod>${SEO_LASTMOD}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`
    ).join("\n");

    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`
    );
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: "spa",
    });

    // HMR is disabled in this environment; intercept /@vite/client so Vite 8 never opens
    // a failing WebSocket connection while preserving CSS injection and HMR context APIs.
    app.get("/@vite/client", (_req, res) => {
      res.setHeader("Content-Type", "application/javascript; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      res.send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll(\`link[rel="stylesheet"][data-vite-dev-id="\${CSS.escape(id)}"]\`).forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptDeps() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return \`\${pathname}?\${queryToInject}\${search ? "&" + search.slice(1) : ""}\${hash || ""}\`;
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    app.use(async (req, res, next) => {
      if (!isHtmlPageRequest(req)) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(__dirname, "index.html");
        const rawHtml = await fs.promises.readFile(indexPath, "utf-8");
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const finalHtml = injectSeoIntoHtml(transformed, req);
        res.status(200).setHeader("Content-Type", "text/html; charset=utf-8").end(finalHtml);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    const distIndexPath = path.join(distPath, "index.html");
    app.use(express.static(distPath, { index: false }));
    app.get("*", (req, res) => {
      try {
        const rawHtml = fs.readFileSync(distIndexPath, "utf-8");
        const finalHtml = injectSeoIntoHtml(rawHtml, req);
        res.status(200).setHeader("Content-Type", "text/html; charset=utf-8").end(finalHtml);
      } catch {
        res.sendFile(distIndexPath);
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Rokhsanj server listening on http://localhost:${PORT}`);
  });
}

startServer();
