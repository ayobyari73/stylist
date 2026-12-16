import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-4-hydrogen";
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

async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === "object" && err !== null && "status" in err
          ? Number((err as { status?: number }).status)
          : 0;
      const isRetryable = status === 503 || status === 502 || status === 500 || status === 429;
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

const VALID_SHAPES = ["oval", "round", "square", "oblong", "heart", "diamond", "triangle"] as const;
const VALID_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const VALID_PREFS = new Set(["neutral", "female", "male"]);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "8mb" }));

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

      if (typeof imageBase64 !== "string" || imageBase64.length < 100 || imageBase64.length > 7_500_000) {
        res.status(400).json({ error: "تصویر ارسال‌شده نامعتبر یا بیش از حد بزرگ است." });
        return;
      }

      const safeMime = typeof mimeType === "string" && VALID_MIMES.has(mimeType) ? mimeType : "image/jpeg";
      const safePref =
        typeof stylePreference === "string" && VALID_PREFS.has(stylePreference)
          ? stylePreference
          : "neutral";

      const ai = createGeminiClient();

      const metricsContext =
        metrics && typeof metrics === "object"
          ? `
اندازه‌گیری‌های هندسی سه‌بعدی (استخراج‌شده از ۴۷۸ نقطه لندمارک صورت):
- نسبت طول صورت (برآورد خط رویش تا چانه) به عرض گونه: ${Number(metrics.lengthToWidthRatio ?? 0).toFixed(2)}
- نسبت عرض پیشانی به عرض گونه: ${Number(metrics.foreheadToCheekRatio ?? 0).toFixed(2)}
- نسبت عرض فک به عرض گونه: ${Number(metrics.jawToCheekRatio ?? 0).toFixed(2)}
- نسبت عرض فک به عرض پیشانی: ${Number(metrics.jawToForeheadRatio ?? 0).toFixed(2)}
- شاخص باریک‌شدن چانه (کمتر = چانه تیزتر): ${Number(metrics.chinTaperRatio ?? 0).toFixed(2)}
- زاویه فک (Gonial Angle): ${Number(metrics.jawAngleDeg ?? 0).toFixed(1)} درجه
- پروفایل نسبی عرض‌ها (۱۰۰ = عریض‌ترین بخش): پیشانی ${Math.round(metrics.widthProfile?.forehead ?? 0)}، گونه ${Math.round(metrics.widthProfile?.cheekbones ?? 0)}، فک ${Math.round(metrics.widthProfile?.jawline ?? 0)}، چانه ${Math.round(metrics.widthProfile?.chin ?? 0)}
- زاویه سر هنگام ثبت: افقی ${Number(metrics.pose?.yawDeg ?? 0).toFixed(1)}°، کجی ${Number(metrics.pose?.rollDeg ?? 0).toFixed(1)}°
`
          : "اندازه‌گیری‌های لندمارک در دسترس نیست؛ لطفاً تحلیل را کاملاً دقیق از روی تصویر چهره انجام دهید.";

      const prefLabel =
        safePref === "male"
          ? "پیشنهادهای استایل مردانه (مدل موی مردانه، فرم ریش و سبیل، فریم عینک، یقه لباس)"
          : safePref === "female"
          ? "پیشنهادهای استایل زنانه (مدل موی زنانه، کانتورینگ و ابرو و گوشواره، فریم عینک، یقه لباس)"
          : "پیشنهادهای استایل عمومی و کاربردی (مدل مو، فریم عینک، ترفندهای تعادل‌بخشی بصری، یقه لباس)";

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

      const systemInstruction = `شما یک متخصص برجسته آنتروپومتری چهره (Facial Anthropometry)، طراحی ریش (Beard Architecture) و مشاور علمی انتخاب فریم عینک هستید.
وظیفه شما تشخیص دقیق فرم صورت کاربر از میان ۷ فرم استاندارد جهانی و ارائه پیشنهادهای دقیق و کاربردی است:
1. oval (بیضی): طول صورت حدود ۱.۳۵ تا ۱.۵۵ برابر عرض گونه، گونه کمی پهن‌تر از پیشانی و فک، خط فک نرم و منحنی بدون زوایای تیز.
2. round (گرد): نسبت طول به عرض نزدیک به ۱.۰ تا ۱.۲۵، عرض گونه بیشترین مقدار، پیشانی و فک تقریباً هم‌عرض با لبه‌های بسیار نرم و چانه گرد.
3. square (مربعی): نسبت طول به عرض حدود ۱.۰۵ تا ۱.۳۰، پیشانی، گونه و فک تقریباً هم‌عرض، زاویه فک مشخص و تیز، خط فک پهن و قوی.
4. oblong (مستطیلی / کشیده): طول صورت به‌وضوح بیشتر از عرض (نسبت > ۱.۵۲)، عرض پیشانی، گونه و فک نزدیک به هم و متوازی.
5. heart (قلبی): پیشانی پهن‌ترین بخش صورت (یا هم‌عرض با گونه‌های بالا)، خط فک به‌تدریج باریک می‌شود و به چانه ظریف یا نوک‌تیز می‌رسد (گاهی با خط رویش V شکل).
6. diamond (لوزی / الماسی): گونه‌ها به‌طور محسوس پهن‌ترین بخش صورت هستند، هم پیشانی و هم خط فک به‌وضوح باریک‌تر از گونه‌ها هستند و چانه نسبتاً زاویه‌دار یا باریک است.
7. triangle (گلابی / مثلثی): خط فک پهن‌ترین بخش صورت است و عرض صورت از فک به سمت پیشانی باریک‌تر می‌شود.

دستورالعمل‌های دقت علمی:
- تصویر چهره را بادقت بررسی کنید: خط رویش واقعی مو (که سنسور لندمارک ممکن است دقیق نبیند)، برجستگی واقعی استخوان گونه، بافت نرم فک، زاویه استخوان فک، فرم ابرو و پل بینی را با اعداد لندمارک تلفیق کنید.
- اگر مو روی پیشانی ریخته یا سر کمی کج است، در photoQualityNote به‌صورت مؤدبانه و کوتاه یادآوری کنید و در تحلیل اصلی جبران کنید.
- مجموع امتیازها لازم نیست ۱۰۰ باشد؛ برای هر ۷ فرم یک درصد شباهت واقعی (۰ تا ۱۰۰) بدهید به‌طوری که فرم اصلی بالاترین امتیاز را داشته باشد و اگر صورت حالت ترکیبی دارد، فرم دوم را در secondaryShape ذکر کنید.
- تمامی متن‌های خروجی باید به فارسی روان، علمی، دقیق و حرفه‌ای باشند. هیچ متن انگلیسی جز شناسه‌های فرم صورت، styleKey و frameKey نیاورید.
- برای بخش styling دقیقاً مطابق این ترجیح عمل کنید: ${prefLabel}.
- برای بخش beardGuide: ۴ مدل ریش دقیق و متناسب با زاویه فک، طول صورت و فرم چانه همین فرد پیشنهاد دهید (با ذکر دقیق طول میلی‌متری گونه‌ها و چانه، نحوه زدن خط گونه و خط گردن و دلیل تعادل‌بخشی هندسی)، ۲ مدل ریش نامناسب را با دلیل بیان کنید، و یک دستورالعمل کوتاه و کاربردی برای گفتن به آرایشگر (barberSummary) بنویسید.
- برای بخش glassesGuide: ۴ مدل فریم عینک (طبی و آفتابی) دقیق و متناسب با عرض گونه‌ها، فرم ابروها، زاویه فک و تناسبات این چهره پیشنهاد دهید (با ذکر دلیل تعادل‌بخشی هندسی و نکته سایز عدسی و پل بینی)، ۲ مدل فریم نامناسب را با دلیل بیان کنید، و یک راهنمای کوتاه برای خرید در عینک‌سازی (opticianSummary) بنویسید.`;

      const response = await callWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: safeMime,
                  data: imageBase64,
                },
              },
              {
                text: `لطفاً فرم صورت فرد در این تصویر را با حداکثر دقت تشخیص دهید و پیشنهادهای دقیق مدل ریش و استایل را در ساختار JSON خواسته‌شده برگردانید.\n${metricsContext}`,
              },
            ],
          },
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                primaryShape: {
                  type: Type.STRING,
                  enum: [...VALID_SHAPES],
                  description: "شناسه فرم اصلی صورت",
                },
                secondaryShape: {
                  type: Type.STRING,
                  enum: [...VALID_SHAPES, "none"],
                  description: "فرم ثانویه در صورت ترکیبی بودن صورت، در غیر این صورت none",
                },
                confidence: {
                  type: Type.INTEGER,
                  description: "درصد اطمینان تشخیص بین ۵۰ تا ۹۹",
                },
                shapeScores: {
                  type: Type.ARRAY,
                  description: "امتیاز شباهت ۰ تا ۱۰۰ برای هر ۷ فرم صورت",
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      shape: {
                        type: Type.STRING,
                        enum: [...VALID_SHAPES],
                      },
                      score: {
                        type: Type.INTEGER,
                      },
                    },
                    required: ["shape", "score"],
                  },
                },
                hairlineObserved: {
                  type: Type.STRING,
                  description: "توصیف کوتاه خط رویش مو و ارتفاع پیشانی در تصویر",
                },
                summary: {
                  type: Type.STRING,
                  description: "خلاصه تشخیص علمی و دقیق در ۲ تا ۳ جمله به فارسی روان",
                },
                keyTraits: {
                  type: Type.ARRAY,
                  description: "۴ ویژگی کلیدی مشاهده‌شده برای پیشانی، گونه‌ها، خط فک و چانه",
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
                    hairstylesGood: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: "۳ مدل موی بسیار مناسب",
                    },
                    hairstylesAvoid: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: "۲ مدل موی کمتر مناسب",
                    },
                    glasses: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: "۳ مدل فریم عینک مناسب",
                    },
                    groomingOrMakeup: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: "۳ پیشنهاد دقیق برای ریش/سبیل یا کانتورینگ/ابرو و اکسسوری",
                    },
                    necklines: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: "۲ مدل یقه لباس متناسب",
                    },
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
                  description: "راهنمای تخصصی و کامل پیشنهاد مدل ریش بر اساس هندسه فک و چانه فرد",
                  properties: {
                    recommendedBeards: {
                      type: Type.ARRAY,
                      description: "۴ مدل ریش پیشنهادی از بیشترین به کمترین تناسب",
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING, description: "نام فارسی مدل ریش" },
                          styleKey: {
                            type: Type.STRING,
                            enum: [...VALID_BEARD_KEYS],
                            description: "نزدیک‌ترین کلید بصری مدل ریش",
                          },
                          matchPercent: {
                            type: Type.INTEGER,
                            description: "درصد تناسب بین ۸۰ تا ۹۹",
                          },
                          whyItWorks: {
                            type: Type.STRING,
                            description: "توضیح کوتاه و دقیق علت تناسب این مدل با فک و چانه فرد",
                          },
                          trimSpec: {
                            type: Type.STRING,
                            description: "اندازه دقیق اصلاح به میلی‌متر برای گونه و چانه",
                          },
                          cheekAndNeckLine: {
                            type: Type.STRING,
                            description: "دستورالعمل دقیق خط گونه و خط گردن",
                          },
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
                      description: "۲ مدل ریش که بهتر است اجتناب شود",
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING },
                          reason: { type: Type.STRING },
                        },
                        required: ["name", "reason"],
                      },
                    },
                    barberSummary: {
                      type: Type.STRING,
                      description: "یک دستورالعمل کوتاه ۱ تا ۲ جمله‌ای آماده برای گفتن به آرایشگر",
                    },
                  },
                  required: ["recommendedBeards", "avoidBeards", "barberSummary"],
                },
                glassesGuide: {
                  type: Type.OBJECT,
                  description: "راهنمای تخصصی انتخاب فریم عینک طبی و آفتابی متناسب با هندسه چهره فرد",
                  properties: {
                    recommendedFrames: {
                      type: Type.ARRAY,
                      description: "۴ مدل فریم عینک پیشنهادی از بیشترین به کمترین تناسب",
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING, description: "نام فارسی مدل فریم عینک" },
                          frameKey: {
                            type: Type.STRING,
                            enum: [...VALID_FRAME_KEYS],
                            description: "نزدیک‌ترین کلید بصری فریم عینک",
                          },
                          matchPercent: {
                            type: Type.INTEGER,
                            description: "درصد تناسب بین ۸۰ تا ۹۹",
                          },
                          usageType: {
                            type: Type.STRING,
                            enum: ["طبی", "آفتابی", "طبی و آفتابی"],
                          },
                          whyItWorks: {
                            type: Type.STRING,
                            description: "توضیح کوتاه و دقیق علت تناسب این فریم با فرم صورت فرد",
                          },
                          sizeAndBridgeTip: {
                            type: Type.STRING,
                            description: "نکته کاربردی درباره عرض عدسی، پل بینی یا جنس و ضخامت فریم",
                          },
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
                      description: "۲ مدل فریم عینک که بهتر است اجتناب شود",
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING },
                          reason: { type: Type.STRING },
                        },
                        required: ["name", "reason"],
                      },
                    },
                    opticianSummary: {
                      type: Type.STRING,
                      description: "خلاصه ۱ تا ۲ جمله‌ای کاربردی برای انتخاب عینک در فروشگاه یا عینک‌سازی",
                    },
                  },
                  required: ["recommendedFrames", "avoidFrames", "opticianSummary"],
                },
                photoQualityNote: {
                  type: Type.STRING,
                  description: "نکته کوتاه در مورد کیفیت نور/زاویه/پوشیدگی پیشانی یا رشته خالی اگر تصویر ایده‌آل است",
                },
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

      if (message === "MISSING_API_KEY" || message.includes("API_KEY_INVALID") || message.includes("PERMISSION_DENIED")) {
        res.status(503).json({
          error: "کلید سرویس هوش مصنوعی تنظیم یا تأیید نشده است. لطفاً در بخش Settings > Secrets کلید را بررسی کنید.",
        });
        return;
      }
      if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
        res.status(429).json({
          error: "سقف درخواست سرویس هوش مصنوعی تکمیل شده است. لطفاً کمی بعد دوباره تلاش کنید.",
        });
        return;
      }
      res.status(500).json({
        error: "در تحلیل هوشمند تصویر خطایی رخ داد. لطفاً دوباره امتحان کنید.",
      });
    }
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
