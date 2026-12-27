/**
 * Central brand & social growth configuration.
 * Override VITE_TELEGRAM_CHANNEL_URL in your server environment variables
 * to point users straight to your official Telegram channel.
 */
const envChannel =
  typeof import.meta !== "undefined" && import.meta.env?.VITE_TELEGRAM_CHANNEL_URL
    ? String(import.meta.env.VITE_TELEGRAM_CHANNEL_URL).trim()
    : "";

export const TELEGRAM_CHANNEL_URL = envChannel || "https://t.me/rokhsanj";
export const TELEGRAM_CHANNEL_HANDLE = (() => {
  try {
    const parsed = new URL(TELEGRAM_CHANNEL_URL);
    const seg = parsed.pathname.replace(/^\/+/, "").split("/")[0];
    return seg ? `@${seg}` : "@rokhsanj";
  } catch {
    return "@rokhsanj";
  }
})();

export const APP_SHARE_TAGLINE =
  "من فرم صورتم و پیشنهاد عینک و استایل اختصاصی‌ام رو با «رخ‌سنج» گرفتم! تو هم رایگان امتحان کن:";
