export type BehaviorCategory =
  | "navigation"
  | "scroll"
  | "interaction"
  | "camera"
  | "history"
  | "pwa";

export interface BehaviorLogEntry {
  id: string;
  clientSessionId: string;
  installDeviceId?: string;
  timestamp: string;
  timeFormatted: string;
  category: BehaviorCategory;
  section: string;
  action: string;
  details: string;
  scrollY: number;
  scrollPercent: number;
  viewport: string;
}

export interface SectionBehaviorSummary {
  section: string;
  visits: number;
  interactions: number;
  scrollEvents: number;
  maxScrollPercent: number;
}

const CLIENT_SESSION_ID = `usr_${Math.random().toString(36).slice(2, 8)}`;
const RECORDING_KEY = "rokhsanj_behavior_recording_v1";
const PWA_INSTALL_ID_KEY = "rokhsanj_pwa_install_id_v1";
const MAX_LOCAL_LOGS = 400;

let memoryLogs: BehaviorLogEntry[] = [];
let isRecordingEnabled: boolean | null = null;
const listeners = new Set<() => void>();

function formatTimeFa(date: Date): string {
  const pad2 = (n: number) => String(n).padStart(2, "0");
  const pad3 = (n: number) => String(n).padStart(3, "0");
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}.${pad3(date.getMilliseconds())}`;
}

export function getClientSessionId(): string {
  return CLIENT_SESSION_ID;
}

export function getViewportInfo(): string {
  if (typeof window === "undefined") return "—";
  return `${window.innerWidth}×${window.innerHeight}`;
}

export function getScrollMetrics(): { scrollY: number; scrollPercent: number } {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { scrollY: 0, scrollPercent: 0 };
  }
  const scrollY = Math.max(0, Math.round(window.scrollY || window.pageYOffset || 0));
  const docHeight = Math.max(
    document.documentElement.scrollHeight,
    document.body?.scrollHeight ?? 0
  );
  const scrollable = Math.max(0, docHeight - window.innerHeight);
  const scrollPercent =
    scrollable > 0 ? Math.min(100, Math.max(0, Math.round((scrollY / scrollable) * 100))) : 0;
  return { scrollY, scrollPercent };
}

export function isBehaviorRecording(): boolean {
  if (isRecordingEnabled !== null) return isRecordingEnabled;
  try {
    const stored = localStorage.getItem(RECORDING_KEY);
    isRecordingEnabled = stored !== "false";
  } catch {
    isRecordingEnabled = true;
  }
  return isRecordingEnabled;
}

export function setBehaviorRecording(enabled: boolean) {
  isRecordingEnabled = enabled;
  try {
    localStorage.setItem(RECORDING_KEY, enabled ? "true" : "false");
  } catch {
    // Ignore storage errors
  }
  listeners.forEach((cb) => cb());
}

export function getBehaviorLogs(): BehaviorLogEntry[] {
  return memoryLogs;
}

export function subscribeBehaviorLogs(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function logBehavior(params: {
  category: BehaviorCategory;
  section: string;
  action: string;
  details?: string;
  installDeviceId?: string;
  force?: boolean;
  scrollY?: number;
  scrollPercent?: number;
}): void {
  if (!params.force && !isBehaviorRecording()) return;

  const now = new Date();
  const scroll =
    typeof params.scrollY === "number" && typeof params.scrollPercent === "number"
      ? { scrollY: params.scrollY, scrollPercent: params.scrollPercent }
      : getScrollMetrics();

  const entry: BehaviorLogEntry = {
    id: `log_${now.getTime()}_${Math.random().toString(36).slice(2, 7)}`,
    clientSessionId: CLIENT_SESSION_ID,
    ...(params.installDeviceId ? { installDeviceId: params.installDeviceId } : {}),
    timestamp: now.toISOString(),
    timeFormatted: formatTimeFa(now),
    category: params.category,
    section: params.section,
    action: params.action,
    details: params.details ?? "",
    scrollY: scroll.scrollY,
    scrollPercent: scroll.scrollPercent,
    viewport: getViewportInfo(),
  };

  memoryLogs = [entry, ...memoryLogs].slice(0, MAX_LOCAL_LOGS);
  listeners.forEach((cb) => cb());

  // Ship event asynchronously to server-side admin-only store (non-blocking)
  if (typeof fetch === "function") {
    fetch("/api/behavior-logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
      keepalive: true,
    }).catch(() => {
      // Ignore offline/network drop silently so user experience is unaffected
    });
  }
}

export function clearLocalBehaviorLogs(): void {
  memoryLogs = [];
  listeners.forEach((cb) => cb());
}

export function reportPwaInstallOnce(params: {
  section: string;
  method: "prompt" | "appinstalled" | "standalone";
}): void {
  try {
    if (localStorage.getItem(PWA_INSTALL_ID_KEY)) return;
    const installDeviceId = `pwa_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(PWA_INSTALL_ID_KEY, installDeviceId);

    const ua = typeof navigator !== "undefined" ? navigator.userAgent.toLowerCase() : "";
    const platformLabel = /iphone|ipad|ipod/.test(ua)
      ? "iOS"
      : /android/.test(ua)
        ? "اندروید"
        : "دسکتاپ";
    const methodLabel =
      params.method === "standalone"
        ? "اجرای نصب‌شده (Home Screen)"
        : "نصب مستقیم مرورگر";

    logBehavior({
      category: "pwa",
      section: params.section,
      action: "نصب نسخه موبایل (PWA)",
      details: `پلتفرم: ${platformLabel} · روش: ${methodLabel} · ابعاد: ${getViewportInfo()}`,
      installDeviceId,
    });
  } catch {
    // Ignore storage failures
  }
}

export function summarizeSections(
  logs: BehaviorLogEntry[],
  knownSections: string[]
): SectionBehaviorSummary[] {
  const map = new Map<string, SectionBehaviorSummary>();

  for (const name of knownSections) {
    map.set(name, {
      section: name,
      visits: 0,
      interactions: 0,
      scrollEvents: 0,
      maxScrollPercent: 0,
    });
  }

  for (const log of logs) {
    const existing = map.get(log.section);
    if (!existing) continue;

    if (log.category === "navigation") {
      existing.visits += 1;
    } else if (log.category === "scroll") {
      existing.scrollEvents += 1;
    } else {
      existing.interactions += 1;
    }

    if (log.scrollPercent > existing.maxScrollPercent) {
      existing.maxScrollPercent = log.scrollPercent;
    }
  }

  return Array.from(map.values());
}
