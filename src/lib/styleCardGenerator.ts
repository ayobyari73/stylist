import { FACE_SHAPES, formatFaNumber } from "../data/faceShapes";
import { FaceShapeId, StylePreference } from "../types/face";

export interface StyleCardPayload {
  shapeId: FaceShapeId;
  confidence: number;
  stylePreference: StylePreference;
  topGlassesName: string;
  topGlassesTip?: string;
  topHairName: string;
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

/**
 * Renders a crisp high-resolution RTL Persian summary card PNG client-side
 * that users can save to their gallery and show directly to a barber or optician.
 */
export async function downloadPersonalStyleCard(payload: StyleCardPayload): Promise<void> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const width = 1080;
  const height = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const fontSans = `"Vazirmatn", system-ui, -apple-system, sans-serif`;
  const shapeMeta = FACE_SHAPES[payload.shapeId];
  const styleLabel =
    payload.stylePreference === "male"
      ? "مردانه"
      : payload.stylePreference === "female"
        ? "زنانه"
        : "عمومی";

  // Canvas background (warm atelier alabaster)
  ctx.fillStyle = "#F6F5F1";
  ctx.fillRect(0, 0, width, height);

  // Subtle emerald top band
  ctx.fillStyle = "#0F5C4D";
  ctx.fillRect(0, 0, width, 16);

  // Outer card frame
  drawRoundedRect(ctx, 56, 60, width - 112, height - 120, 40);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = "#E4E0D8";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Brand header (RTL right-aligned)
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.fillStyle = "#0F5C4D";
  ctx.font = `800 42px ${fontSans}`;
  ctx.fillText("رخ‌سنج", width - 110, 148);

  ctx.fillStyle = "#75766F";
  ctx.font = `500 22px ${fontSans}`;
  ctx.textAlign = "left";
  ctx.fillText("کارت خلاصه استایل شخصی", 110, 144);

  // Divider
  ctx.strokeStyle = "#ECE9E2";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(110, 186);
  ctx.lineTo(width - 110, 186);
  ctx.stroke();

  // Optional user portrait thumbnail on the left
  let contentRight = width - 110;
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
      const py = 230;
      const pw = 240;
      const ph = 300;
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

      textMaxW = width - 220 - 275;
    } catch {
      // Skip portrait cleanly if image loading fails
    }
  }

  // Primary Shape Title & Meta
  ctx.textAlign = "right";
  ctx.fillStyle = "#0F5C4D";
  ctx.font = `700 24px ${fontSans}`;
  const confText =
    payload.confidence > 0
      ? `سبک ${styleLabel}  ·  اطمینان ${formatFaNumber(payload.confidence)}٪`
      : `سبک ${styleLabel}  ·  انتخاب سریع`;
  ctx.fillText(confText, contentRight, 268);

  ctx.fillStyle = "#161715";
  ctx.font = `800 58px ${fontSans}`;
  ctx.fillText(`فرم صورت ${shapeMeta.nameFa}`, contentRight, 344);

  ctx.fillStyle = "#555650";
  ctx.font = `500 24px ${fontSans}`;
  ctx.fillText(shapeMeta.shortTag, contentRight, 392);

  // Summary paragraph
  ctx.fillStyle = "#3F413C";
  ctx.font = `400 23px ${fontSans}`;
  wrapRtlText(ctx, payload.summaryText, contentRight, 452, textMaxW, 38, 3);

  // Metrics strip (if geometric data exists)
  let nextY = 588;
  if (payload.lengthToWidthRatio || payload.jawAngleDeg) {
    drawRoundedRect(ctx, 110, nextY, width - 220, 108, 22);
    ctx.fillStyle = "#F6F5F1";
    ctx.fill();

    const cols = [
      {
        label: "نسبت طول به عرض",
        value: payload.lengthToWidthRatio
          ? formatFaNumber(payload.lengthToWidthRatio, 2)
          : shapeMeta.idealRatioRange,
      },
      {
        label: "زاویه خط فک",
        value: payload.jawAngleDeg ? `${formatFaNumber(payload.jawAngleDeg, 1)}°` : "استاندارد",
      },
      { label: "بازه مرجع", value: shapeMeta.idealRatioRange },
    ];
    const colW = (width - 220) / 3;
    cols.forEach((c, idx) => {
      const cx = width - 110 - colW * idx - colW / 2;
      ctx.textAlign = "center";
      ctx.fillStyle = "#75766F";
      ctx.font = `500 20px ${fontSans}`;
      ctx.fillText(c.label, cx, nextY + 42);
      ctx.fillStyle = "#161715";
      ctx.font = `800 30px ${fontSans}`;
      ctx.fillText(c.value, cx, nextY + 84);
    });
    nextY += 144;
  } else {
    nextY = 590;
  }

  // Top 3 Personalized Picks Cards
  ctx.textAlign = "right";
  ctx.fillStyle = "#161715";
  ctx.font = `800 30px ${fontSans}`;
  ctx.fillText("پیشنهادهای برتر اختصاصی شما", width - 110, nextY + 24);
  nextY += 56;

  const cards = [
    {
      badge: "۰۱ · بهترین فریم عینک",
      title: payload.topGlassesName,
      note: payload.topGlassesTip || "هم‌عرض با گونه‌ها و متعادل‌کننده خط فک",
    },
    ...(payload.topBeardName && payload.stylePreference !== "female"
      ? [
          {
            badge: "۰۲ · بهترین مدل ریش",
            title: payload.topBeardName,
            note: "تنظیم‌شده برای تقویت تناسبات طبیعی خط فک",
          },
        ]
      : []),
    {
      badge:
        payload.topBeardName && payload.stylePreference !== "female"
          ? "۰۳ · بهترین مدل مو"
          : "۰۲ · بهترین مدل مو",
      title: payload.topHairName,
      note: "ایجاد تعادل حجمی با طول صورت و پیشانی",
    },
  ];

  cards.forEach((card) => {
    const ch = 132;
    drawRoundedRect(ctx, 110, nextY, width - 220, ch, 24);
    ctx.fillStyle = "#FBFBF9";
    ctx.fill();
    ctx.strokeStyle = "#E4E0D8";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Right emerald accent stripe
    drawRoundedRect(ctx, width - 122, nextY + 26, 6, ch - 52, 3);
    ctx.fillStyle = "#0F5C4D";
    ctx.fill();

    ctx.textAlign = "right";
    ctx.fillStyle = "#A87F43";
    ctx.font = `700 20px ${fontSans}`;
    ctx.fillText(card.badge, width - 146, nextY + 42);

    ctx.fillStyle = "#161715";
    ctx.font = `800 32px ${fontSans}`;
    ctx.fillText(card.title, width - 146, nextY + 84);

    ctx.fillStyle = "#555650";
    ctx.font = `400 21px ${fontSans}`;
    ctx.fillText(card.note, width - 146, nextY + 116);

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
  ctx.fillText("قابل ارائه به آرایشگر و عینک‌ساز برای انتخاب دقیق‌تر", width - 110, height - 90);

  ctx.textAlign = "left";
  ctx.fillStyle = "#0F5C4D";
  ctx.font = `700 20px ${fontSans}`;
  ctx.fillText("rokhsanj", 110, height - 90);

  const link = document.createElement("a");
  link.download = `rokhsanj-${payload.shapeId}-style-card.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
