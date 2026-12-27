import { FACE_SHAPES, formatFaNumber } from "../data/faceShapes";
import { FaceShapeId, StylePreference, UserProfile, isChildUser } from "../types/face";

export interface StyleCardStepItem {
  badge: string;
  title: string;
  fact: string;
}

export interface StyleCardPayload {
  shapeId: FaceShapeId;
  confidence: number;
  stylePreference: StylePreference;
  userProfile?: UserProfile | null;
  steps?: StyleCardStepItem[];
  topGlassesName?: string;
  topGlassesTip?: string;
  topHairName?: string;
  topBeardName?: string;
  lengthToWidthRatio?: number;
  jawAngleDeg?: number;
  summaryText: string;
  userImageDataUrl?: string | null;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapRtlText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 3
): number {
  const words = text.split(/\s+/);
  let line = "";
  let currentY = y;
  let lineCount = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
      lineCount += 1;
      if (lineCount >= maxLines - 1) {
        const rest = [line, ...words.slice(i + 1)].join(" ");
        const truncated =
          ctx.measureText(rest).width > maxWidth
            ? `${rest.slice(0, Math.max(12, Math.floor(rest.length * 0.72)))}...`
            : rest;
        ctx.fillText(truncated, x, currentY);
        return currentY + lineHeight;
      }
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

export async function renderPersonalStyleCardCanvas(
  payload: StyleCardPayload
): Promise<HTMLCanvasElement> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const width = 1080;
  const height = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("CANVAS_UNAVAILABLE");
  }

  const fontSans = `"Vazirmatn", system-ui, -apple-system, sans-serif`;
  const shapeMeta = FACE_SHAPES[payload.shapeId];
  const isChild = isChildUser(payload.userProfile);
  const audienceLabel = isChild
    ? `کودک${payload.userProfile?.age ? ` · ${formatFaNumber(payload.userProfile.age)} سال` : ""}`
    : payload.userProfile?.gender === "female"
      ? `خانم${payload.userProfile.age ? ` · ${formatFaNumber(payload.userProfile.age)} سال` : ""}`
      : payload.userProfile?.gender === "male"
        ? `آقا${payload.userProfile.age ? ` · ${formatFaNumber(payload.userProfile.age)} سال` : ""}`
        : payload.stylePreference === "female"
          ? "زنانه"
          : payload.stylePreference === "male"
            ? "مردانه"
            : "عمومی";

  // Canvas background
  ctx.fillStyle = "#F6F5F1";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#0F5C4D";
  ctx.fillRect(0, 0, width, 16);

  drawRoundedRect(ctx, 56, 60, width - 112, height - 120, 40);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = "#E4E0D8";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Header
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.fillStyle = "#0F5C4D";
  ctx.font = `800 42px ${fontSans}`;
  ctx.fillText("رخ‌سنج", width - 110, 146);

  ctx.fillStyle = "#75766F";
  ctx.font = `500 22px ${fontSans}`;
  ctx.textAlign = "left";
  ctx.fillText(
    payload.userProfile?.name
      ? `کارت استایل اختصاصی ${payload.userProfile.name}`
      : "کارت خلاصه استایل شخصی",
    110,
    142
  );

  ctx.strokeStyle = "#ECE9E2";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(110, 184);
  ctx.lineTo(width - 110, 184);
  ctx.stroke();

  const contentRight = width - 110;
  let textMaxW = width - 220;

  if (payload.userImageDataUrl) {
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("img"));
        img.src = payload.userImageDataUrl!;
      });

      const px = 110;
      const py = 228;
      const pw = 232;
      const ph = 290;
      ctx.save();
      drawRoundedRect(ctx, px, py, pw, ph, 24);
      ctx.clip();
      const scale = Math.max(pw / img.width, ph / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
      ctx.restore();
      drawRoundedRect(ctx, px, py, pw, ph, 24);
      ctx.strokeStyle = "#E4E0D8";
      ctx.lineWidth = 2;
      ctx.stroke();

      textMaxW = width - 220 - 266;
    } catch {
      // Skip portrait cleanly
    }
  }

  // Title & Meta
  ctx.textAlign = "right";
  ctx.fillStyle = "#0F5C4D";
  ctx.font = `700 24px ${fontSans}`;
  const confText =
    payload.confidence > 0
      ? `${audienceLabel}  ·  اطمینان ${formatFaNumber(payload.confidence)}٪`
      : audienceLabel;
  ctx.fillText(confText, contentRight, 266);

  ctx.fillStyle = "#161715";
  ctx.font = `800 56px ${fontSans}`;
  ctx.fillText(`فرم صورت ${shapeMeta.nameFa}`, contentRight, 340);

  ctx.fillStyle = "#555650";
  ctx.font = `500 24px ${fontSans}`;
  ctx.fillText(shapeMeta.shortTag, contentRight, 386);

  ctx.fillStyle = "#3F413C";
  ctx.font = `400 22px ${fontSans}`;
  wrapRtlText(ctx, payload.summaryText, contentRight, 444, textMaxW, 36, 3);

  let nextY = 568;
  ctx.textAlign = "right";
  ctx.fillStyle = "#161715";
  ctx.font = `800 30px ${fontSans}`;
  ctx.fillText("۳ پیشنهاد اختصاصی شما", width - 110, nextY + 28);
  nextY += 62;

  const cards: StyleCardStepItem[] =
    payload.steps && payload.steps.length > 0
      ? payload.steps.slice(0, 3)
      : [
          {
            badge: "۰۱ · عینک مناسب",
            title: payload.topGlassesName || "فریم متعادل",
            fact: payload.topGlassesTip || "هم‌عرض با گونه‌ها و متعادل‌کننده خط فک",
          },
          ...(payload.topBeardName && payload.stylePreference !== "female" && !isChild
            ? [
                {
                  badge: "۰۲ · مدل ریش مناسب",
                  title: payload.topBeardName,
                  fact: "تقویت تناسب طبیعی فک و چانه",
                },
              ]
            : []),
          {
            badge:
              payload.topBeardName && payload.stylePreference !== "female" && !isChild
                ? "۰۳ · مدل مو مناسب"
                : "۰۲ · مدل مو مناسب",
            title: payload.topHairName || "مدل موی متوازن",
            fact: "تعادل حجمی بین پیشانی و طول صورت",
          },
        ];

  cards.forEach((card) => {
    const ch = 162;
    drawRoundedRect(ctx, 110, nextY, width - 220, ch, 26);
    ctx.fillStyle = "#FBFBF9";
    ctx.fill();
    ctx.strokeStyle = "#E4E0D8";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    drawRoundedRect(ctx, width - 124, nextY + 28, 7, ch - 56, 3.5);
    ctx.fillStyle = "#0F5C4D";
    ctx.fill();

    ctx.textAlign = "right";
    ctx.fillStyle = "#A87F43";
    ctx.font = `700 21px ${fontSans}`;
    ctx.fillText(card.badge, width - 150, nextY + 42);

    ctx.fillStyle = "#161715";
    ctx.font = `800 32px ${fontSans}`;
    ctx.fillText(card.title, width - 150, nextY + 86);

    ctx.fillStyle = "#4A4C47";
    ctx.font = `400 21px ${fontSans}`;
    wrapRtlText(ctx, card.fact, width - 150, nextY + 124, width - 290, 28, 2);

    nextY += ch + 22;
  });

  // Footer
  ctx.strokeStyle = "#ECE9E2";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(110, height - 134);
  ctx.lineTo(width - 110, height - 134);
  ctx.stroke();

  ctx.textAlign = "right";
  ctx.fillStyle = "#555650";
  ctx.font = `600 20px ${fontSans}`;
  ctx.fillText(
    isChild
      ? "پیشنهاد اختصاصی و ایمن کودک — ساخته شده با رخ‌سنج"
      : "قابل ارائه به آرایشگر و عینک‌ساز برای انتخاب دقیق‌تر",
    width - 110,
    height - 90
  );

  ctx.textAlign = "left";
  ctx.fillStyle = "#0F5C4D";
  ctx.font = `700 20px ${fontSans}`;
  ctx.fillText("rokhsanj", 110, height - 90);

  return canvas;
}

export async function generateStyleCardBlob(payload: StyleCardPayload): Promise<Blob | null> {
  const canvas = await renderPersonalStyleCardCanvas(payload);
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}

export async function downloadPersonalStyleCard(payload: StyleCardPayload): Promise<void> {
  const canvas = await renderPersonalStyleCardCanvas(payload);
  const link = document.createElement("a");
  link.download = `rokhsanj-${payload.shapeId}-style-card.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
