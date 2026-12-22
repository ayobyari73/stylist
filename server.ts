import "dotenv/config";
import crypto from "crypto";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = "gemini-4-hydrogen";
const SECONDARY_MODEL = "gemini-3.5-flash-lite";
const MEDIAPIPE_TASK_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

let cachedLandmarkerTask: Buffer | null = null;

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("MISSING_API_KEY");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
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

async function callWithFallback<T>(
  fn: (model: string, signal: AbortSignal) => Promise<T>
): Promise<T> {
  const sequence = [PRIMARY_MODEL, SECONDARY_MODEL];
  let lastError: unknown;

  for (let i = 0; i < sequence.length; i++) {
    const model = sequence[i];
    try {
      const signal = AbortSignal.timeout(15_000);
      return await fn(model, signal);
    } catch (err: unknown) {
      lastError = err;
      if (!isTransientError(err) || i === sequence.length - 1) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * (i + 1)));
    }
  }
  throw lastError;
}

const VALID_SHAPES = ["oval", "round", "square", "oblong", "heart", "diamond", "triangle"] as const;
const VALID_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const VALID_PREFS = new Set(["neutral", "female", "male"]);
const VALID_BEARD_KEYS = [
  "heavy_stubble",
  "short_boxed",
  "corporate_full",
  "ducktail",
  "balbo",
  "van_dyke",
  "full_goatee",
  "garibaldi",
  "anchor",
  "verdi",
] as const;
const VALID_FRAME_KEYS = [
  "rectangular",
  "wayfarer",
  "browline",
  "aviator",
  "round_classic",
  "cat_eye",
  "geometric_hex",
  "oval_slim",
  "oversized_square",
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

  // Serve MediaPipe WASM files locally from node_modules to avoid third-party CDN issues
  const wasmDir = path.resolve(__dirname, "node_modules/@mediapipe/tasks-vision/wasm");
  if (fs.existsSync(wasmDir)) {
    app.use(
      "/mediapipe-wasm",
      express.static(wasmDir, {
        maxAge: "1d",
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(".wasm")) {
            res.setHeader("Content-Type", "application/wasm");
          }
        },
      })
    );
  }

  // Cached proxy for MediaPipe FaceLandmarker float16 task file
  app.get("/api/models/face_landmarker.task", async (_req, res) => {
    try {
      if (!cachedLandmarkerTask) {
        const upstream = await fetch(MEDIAPIPE_TASK_URL);
        if (!upstream.ok) {
          res.status(502).json({ error: "خطا در دریافت مدل تشخیص نقاط چهره." });
          return;
        }
        const arrayBuffer = await upstream.arrayBuffer();
        cachedLandmarkerTask = Buffer.from(arrayBuffer);
      }
      res.setHeader("Content-Type", "application/octet-stream");
      res.setHeader("Cache-Control", "public, max-age=86400");
      res.send(cachedLandmarkerTask);
    } catch (error) {
      console.error("Failed to fetch face_landmarker.task:", error);
      res.status(502).json({ error: "امکان بارگذاری مدل ردیابی چهره وجود ندارد." });
    }
  });

  // High-precision hybrid facial shape analysis endpoint
  app.post("/api/analyze-face", async (req, res) => {
    try {
      const { imageBase64, mimeType, metrics, stylePreference } = req.body ?? {};

      if (typeof imageBase64 !== "string" || imageBase64.length < 100 || imageBase64.length > 5_500_000) {
        res.status(400).json({ error: "تصویر ارسال‌شده نامعتبر یا بیش از حد بزرگ است." });
        return;
      }

      const safeMime =
        typeof mimeType === "string" && VALID_MIMES.has(mimeType)
          ? mimeType
          : "image/jpeg";
      const safePref =
        typeof stylePreference === "string" && VALID_PREFS.has(stylePreference)
          ? stylePreference
          : "neutral";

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

      const prefLabel =
        safePref === "male"
          ? "پیشنهادهای استایل مردانه (مدل مو، فرم ریش و سبیل، عینک، یقه لباس)"
          : safePref === "female"
          ? "پیشنهادهای استایل زنانه (مدل مو، کانتورینگ و ابرو و گوشواره، عینک، یقه لباس)"
          : "پیشنهادهای استایل عمومی (مدل مو، عینک، تعادل‌بخشی بصری، یقه لباس)";

      const systemInstruction = `شما متخصص برجسته آنتروپومتری چهره، طراحی ریش و انتخاب فریم عینک هستید.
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
- متن‌ها را کوتاه، دقیق و علمی بنویسید (بدون انگلیسی به جز شناسه‌ها).
- بخش styling مطابق ترجیح کاربر: ${prefLabel}.
- بخش beardGuide: دقیقاً ۳ مدل ریش برتر با اندازه اصلاح میلی‌متری و خط گونه/گردن، ۲ مدل نامناسب، و یک جمله کوتاه برای آرایشگر.
- بخش glassesGuide: دقیقاً ۳ فریم برتر (طبی/آفتابی) با دلیل و نکته سایز عدسی/پل بینی، ۲ فریم نامناسب، و یک جمله کوتاه برای عینک‌سازی.`;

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
              thinkingLevel: model === SECONDARY_MODEL ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW,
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
                      shape: { type: Type.STRING, enum: [...VALID_SHAPES] },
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
                          styleKey: { type: Type.STRING, enum: [...VALID_BEARD_KEYS] },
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
                          frameKey: { type: Type.STRING, enum: [...VALID_FRAME_KEYS] },
                          matchPercent: { type: Type.INTEGER },
                          usageType: { type: Type.STRING, enum: ["طبی", "آفتابی", "طبی و آفتابی"] },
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

      const parsed = JSON.parse(rawText);
      res.json({ analysis: parsed });
    } catch (err: unknown) {
      console.error("Face analysis API error:", err);
      const message = err instanceof Error ? err.message : String(err);

      if (
        message === "MISSING_API_KEY" ||
        message.includes("API_KEY_INVALID") ||
        message.includes("PERMISSION_DENIED")
      ) {
        res.status(503).json({
          error:
            "کلید سرویس هوش مصنوعی تنظیم یا تأیید نشده است. لطفاً در بخش Settings > Secrets کلید را بررسی کنید.",
          retryable: false,
          code: "CONFIG",
        });
        return;
      }
      if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
        res.status(429).json({
          error: "سرویس تحلیل هوشمند موقتاً شلوغ است؛ اما تحلیل دقیق هندسی چهره شما آماده است.",
          retryable: true,
          code: "RATE_LIMIT",
        });
        return;
      }
      if (isTransientError(err)) {
        res.status(503).json({
          error: "سرویس تحلیل هوشمند موقتاً شلوغ است؛ اما تحلیل دقیق هندسی چهره شما آماده است.",
          retryable: true,
          code: "OVERLOADED",
        });
        return;
      }
      res.status(500).json({
        error: "در تحلیل هوشمند تصویر خطایی رخ داد. لطفاً دوباره امتحان کنید.",
        retryable: true,
        code: "INTERNAL",
      });
    }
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
    });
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

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Rokhsanj server listening on http://localhost:${PORT}`);
  });
}

startServer();
