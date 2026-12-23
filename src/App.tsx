import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Camera,
  Download,
  FileBarChart2,
  Glasses,
  Scissors,
  Terminal,
} from "lucide-react";
import {
  AiFaceAnalysis,
  GeometricAssessment,
  SavedScanRecord,
  StylePreference,
} from "./types/face";
import { CameraScanner, CapturedFacePayload } from "./components/CameraScanner";
import { AnalysisReport } from "./components/AnalysisReport";
import { BeardAdvisor } from "./components/BeardAdvisor";
import { GlassesAdvisor } from "./components/GlassesAdvisor";
import { HairStyleAdvisor } from "./components/HairStyleAdvisor";
import { ShapeAtlas } from "./components/ShapeAtlas";
import { ScanHistory } from "./components/ScanHistory";
import { BehaviorConsole } from "./components/BehaviorConsole";
import { AdminAuthModal } from "./components/AdminAuthModal";
import { MobileInstallSheet, OfflineIndicator } from "./components/MobileInstallModal";
import { usePWAInstall } from "./hooks/usePWAInstall";
import {
  clearScanHistory,
  deleteScanRecord,
  loadScanHistory,
  saveScanRecord,
} from "./lib/storage";
import {
  getScrollMetrics,
  getViewportInfo,
  logBehavior,
  reportPwaInstallOnce,
} from "./lib/behaviorLogger";
import { FACE_SHAPES, formatFaNumber } from "./data/faceShapes";

type VisitorTab = "scan" | "report" | "glasses" | "beards" | "library";
type ActiveTab = VisitorTab | "console";
type LibrarySubTab = "atlas" | "history";
type GroomingSubTab = "beard" | "hair";

const VISITOR_SECTION_LABELS: Record<VisitorTab, string> = {
  scan: "اسکن دوربین",
  report: "نتیجه تحلیل",
  glasses: "راهنمای عینک",
  beards: "مدل‌های ریش",
  library: "اطلس و تاریخچه",
};

const ALL_SECTION_LABELS: Record<ActiveTab, string> = {
  ...VISITOR_SECTION_LABELS,
  console: "کنسول ادمین",
};

const KNOWN_VISITOR_SECTIONS = Object.values(VISITOR_SECTION_LABELS);

interface ActiveSession {
  id: string;
  imageDataUrl: string;
  thumbnailDataUrl: string;
  imageBase64: string;
  mimeType: "image/jpeg";
  geometric: GeometricAssessment | null;
  aiAnalysis: AiFaceAnalysis | null;
}

const AUTO_RETRY_DELAYS_MS = [1500, 3000] as const;
const PER_ATTEMPT_TIMEOUT_MS = 35_000;
const RETRY_COOLDOWN_SECONDS = 8;
const EXTENDED_COOLDOWN_SECONDS = 30;
const MAX_MANUAL_RETRIES = 3;
const OVERLOADED_FALLBACK_MESSAGE =
  "سرویس تحلیل هوشمند موقتاً شلوغ است؛ اما تحلیل دقیق هندسی چهره شما آماده است.";

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("scan");
  const [librarySubTab, setLibrarySubTab] = useState<LibrarySubTab>("atlas");
  const [groomingSubTab, setGroomingSubTab] = useState<GroomingSubTab>("beard");
  const [stylePreference, setStylePreference] = useState<StylePreference>("male");
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [isAnalyzingAi, setIsAnalyzingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiFallbackNotice, setAiFallbackNotice] = useState(false);
  const [aiRetryAttempt, setAiRetryAttempt] = useState(0);
  const [retryCooldownSec, setRetryCooldownSec] = useState(0);
  const [manualRetryCount, setManualRetryCount] = useState(0);
  const [history, setHistory] = useState<SavedScanRecord[]>([]);
  const [installSheetOpen, setInstallSheetOpen] = useState(false);

  // Admin auth token stored strictly in React memory (never persisted to localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  const activeSectionRef = useRef<string>(ALL_SECTION_LABELS.scan);
  const prevTabRef = useRef<ActiveTab | null>(null);
  const ignoreNextScrollResetRef = useRef<boolean>(false);
  const lastScrollYRef = useRef<number>(0);
  const scrollMilestonesRef = useRef<Set<number>>(new Set());
  const brandTapRef = useRef<{ count: number; lastAt: number; navTimer: number | null }>({
    count: 0,
    lastAt: 0,
    navTimer: null,
  });

  const isAdminSessionRef = useRef<boolean>(false);
  const activeAnalysisIdRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const retryLockRef = useRef<boolean>(false);

  // Countdown timer for Retry button cooldown (prevents rage clicks)
  useEffect(() => {
    if (retryCooldownSec <= 0) return;
    const timer = window.setTimeout(() => {
      setRetryCooldownSec((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [retryCooldownSec]);

  useEffect(() => {
    return () => {
      activeAnalysisIdRef.current += 1;
      abortControllerRef.current?.abort();
    };
  }, []);

  const { isInstalled } = usePWAInstall({
    onInstallConfirmed: (method) => {
      if (isAdminSessionRef.current) return;
      const section =
        activeSectionRef.current === ALL_SECTION_LABELS.console
          ? ALL_SECTION_LABELS.scan
          : activeSectionRef.current;
      reportPwaInstallOnce({ section, method });
    },
  });

  useEffect(() => {
    isAdminSessionRef.current = Boolean(adminToken);
  }, [adminToken]);

  useEffect(() => {
    setHistory(loadScanHistory());

    // Support direct admin entry via /admin, /#/admin, or ?admin=1 without showing admin UI to normal visitors
    const params = new URLSearchParams(window.location.search);
    const wantsAdmin =
      params.get("admin") === "1" ||
      window.location.pathname === "/admin" ||
      window.location.hash === "#/admin";
    if (wantsAdmin) {
      setAdminModalOpen(true);
      window.history.replaceState({}, "", "/");
      return;
    }

    logBehavior({
      category: "navigation",
      section: ALL_SECTION_LABELS.scan,
      action: "ورود اولیه به برنامه",
      details: `ابعاد صفحه: ${getViewportInfo()}`,
    });
  }, []);

  // Keyboard shortcut (Ctrl+Shift+A / Alt+Shift+A) for Admin console access (works on both EN & FA layouts)
  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey || e.altKey) &&
        e.shiftKey &&
        (e.code === "KeyA" || e.key.toLowerCase() === "a")
      ) {
        e.preventDefault();
        if (adminToken) {
          setActiveTab("console");
        } else {
          setAdminModalOpen(true);
        }
      }
    };
    const handleHashChange = () => {
      if (window.location.hash === "#/admin") {
        if (adminToken) {
          setActiveTab("console");
        } else {
          setAdminModalOpen(true);
        }
        window.history.replaceState({}, "", "/");
      }
    };
    window.addEventListener("keydown", handleShortcut);
    window.addEventListener("hashchange", handleHashChange);
    return () => {
      window.removeEventListener("keydown", handleShortcut);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, [adminToken]);

  // Guard console tab: never render console without valid in-memory adminToken
  useEffect(() => {
    if (activeTab === "console" && !adminToken) {
      setActiveTab("scan");
      setAdminModalOpen(true);
    }
  }, [activeTab, adminToken]);

  // Track section visits & scroll resets on tab navigation (skip logging admin-only console browsing)
  useEffect(() => {
    const nextSection = ALL_SECTION_LABELS[activeTab];
    activeSectionRef.current = nextSection;
    scrollMilestonesRef.current = new Set();

    ignoreNextScrollResetRef.current = true;
    window.scrollTo({ top: 0 });
    lastScrollYRef.current = 0;

    const resetTimer = window.setTimeout(() => {
      ignoreNextScrollResetRef.current = false;
    }, 150);

    if (
      !isAdminSessionRef.current &&
      prevTabRef.current !== null &&
      prevTabRef.current !== activeTab &&
      activeTab !== "console" &&
      prevTabRef.current !== "console"
    ) {
      logBehavior({
        category: "navigation",
        section: nextSection,
        action: `بازدید بخش ${nextSection}`,
        details: `انتقال از بخش «${ALL_SECTION_LABELS[prevTabRef.current]}»`,
      });
    }
    prevTabRef.current = activeTab;

    return () => window.clearTimeout(resetTimer);
  }, [activeTab]);

  // Global scroll tracking across visitor sections
  useEffect(() => {
    let debounceTimer: number | null = null;
    let gestureStartY = window.scrollY || 0;
    let gestureActive = false;

    const handleScroll = () => {
      if (ignoreNextScrollResetRef.current) return;
      if (isAdminSessionRef.current || activeSectionRef.current === ALL_SECTION_LABELS.console) return;

      const { scrollY, scrollPercent } = getScrollMetrics();
      if (!gestureActive) {
        gestureStartY = lastScrollYRef.current;
        gestureActive = true;
      }

      if (debounceTimer !== null) {
        window.clearTimeout(debounceTimer);
      }

      debounceTimer = window.setTimeout(() => {
        const deltaY = scrollY - gestureStartY;
        gestureActive = false;

        if (Math.abs(deltaY) < 20) return;

        const direction = deltaY > 0 ? "اسکرول به پایین" : "اسکرول به بالا";
        const milestones = [25, 50, 75, 100];
        let hitMilestone: number | null = null;
        for (const m of milestones) {
          if (scrollPercent >= m && !scrollMilestonesRef.current.has(m)) {
            scrollMilestonesRef.current.add(m);
            hitMilestone = m;
          }
        }

        const milestoneText = hitMilestone
          ? ` · عبور از ${formatFaNumber(hitMilestone)}٪ صفحه`
          : "";

        logBehavior({
          category: "scroll",
          section: activeSectionRef.current,
          action: direction,
          details: `جابجایی ${formatFaNumber(Math.abs(deltaY))}px تا عمق ${formatFaNumber(scrollPercent)}٪${milestoneText}`,
          scrollY,
          scrollPercent,
        });

        lastScrollYRef.current = scrollY;
      }, 280);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (debounceTimer !== null) {
        window.clearTimeout(debounceTimer);
      }
    };
  }, []);

  // Global delegated interaction listener capturing every button, tab, radio, and control click
  useEffect(() => {
    const handleGlobalClick = (event: MouseEvent) => {
      if (isAdminSessionRef.current || activeSectionRef.current === ALL_SECTION_LABELS.console) return;

      const target = event.target as HTMLElement | null;
      if (!target) return;

      const interactive = target.closest(
        "button, a, [role='tab'], [role='radio'], select, input[type='checkbox']"
      ) as HTMLElement | null;
      if (!interactive) return;
      if (
        interactive.closest("[data-log-ignore='true']") ||
        interactive.hasAttribute("data-log-ignore")
      ) {
        return;
      }

      const explicitLabel = interactive.getAttribute("data-log-label");
      const ariaLabel = interactive.getAttribute("aria-label");
      const textLabel = interactive.innerText?.replace(/\s+/g, " ").trim() ?? "";
      const label = (explicitLabel || ariaLabel || textLabel || "المان تعاملی").slice(0, 64);

      const role = interactive.getAttribute("role") || interactive.tagName.toLowerCase();

      logBehavior({
        category: "interaction",
        section: activeSectionRef.current,
        action: `کلیک روی «${label}»`,
        details: `نوع کنترل: ${role}`,
      });
    };

    const handleVisibilityChange = () => {
      if (isAdminSessionRef.current || activeSectionRef.current === ALL_SECTION_LABELS.console) return;
      logBehavior({
        category: "navigation",
        section: activeSectionRef.current,
        action: document.hidden ? "خروج موقت از تب مرورگر" : "بازگشت به تب برنامه",
        details: document.hidden ? "صفحه به پس‌زمینه رفت" : "کاربر به صفحه بازگشت",
      });
    };

    document.addEventListener("click", handleGlobalClick, true);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("click", handleGlobalClick, true);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const handleBrandTap = () => {
    const now = Date.now();
    const state = brandTapRef.current;

    if (state.navTimer !== null) {
      window.clearTimeout(state.navTimer);
      state.navTimer = null;
    }

    const nextCount = now - state.lastAt <= 2000 ? state.count + 1 : 1;
    state.count = nextCount;
    state.lastAt = now;

    if (nextCount >= 5) {
      state.count = 0;
      state.lastAt = 0;
      if (adminToken) {
        setActiveTab("console");
      } else {
        setAdminModalOpen(true);
      }
      return;
    }

    if (nextCount === 1 && activeTab !== "scan") {
      state.navTimer = window.setTimeout(() => {
        state.navTimer = null;
        setActiveTab("scan");
      }, 320);
    }
  };

  const handleAdminAuthenticated = (token: string) => {
    setAdminToken(token);
    setAdminModalOpen(false);
    setActiveTab("console");
  };

  const handleAdminLogout = async () => {
    const tokenToRevoke = adminToken;
    setAdminToken(null);
    setActiveTab("scan");
    if (tokenToRevoke) {
      fetch("/api/admin/logout", {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenToRevoke}` },
      }).catch(() => {});
    }
  };

  const handleAdminSessionExpired = useCallback(() => {
    setAdminToken(null);
    setActiveTab("scan");
    setAdminModalOpen(true);
  }, []);

  const runServerAiAnalysis = useCallback(
    async (
      targetSession: ActiveSession,
      pref: StylePreference,
      options?: { isManualRetry?: boolean; nextManualRetryCount?: number }
    ) => {
      // Cancel any previous in-flight request or backoff sleep
      const requestId = activeAnalysisIdRef.current + 1;
      activeAnalysisIdRef.current = requestId;
      abortControllerRef.current?.abort();

      setIsAnalyzingAi(true);
      setAiError(null);
      setAiFallbackNotice(false);
      setAiRetryAttempt(0);

      const waitBackoff = (ms: number) =>
        new Promise<boolean>((resolve) => {
          const timer = window.setTimeout(() => {
            resolve(activeAnalysisIdRef.current === requestId);
          }, ms);
          // Poll cancellation lightly if aborted early
          const check = window.setInterval(() => {
            if (activeAnalysisIdRef.current !== requestId) {
              window.clearTimeout(timer);
              window.clearInterval(check);
              resolve(false);
            }
          }, 120);
          window.setTimeout(() => window.clearInterval(check), ms + 50);
        });

      const isTransientStatus = (status: number) =>
        status === 503 || status === 502 || status === 504 || status === 500 || status === 429;

      let finalMessage = OVERLOADED_FALLBACK_MESSAGE;
      let isOverloaded = true;
      let succeeded = false;

      try {
        for (let attempt = 0; attempt <= AUTO_RETRY_DELAYS_MS.length; attempt++) {
          if (activeAnalysisIdRef.current !== requestId) return;

          if (attempt > 0) {
            setAiRetryAttempt(attempt);
            const stillActive = await waitBackoff(AUTO_RETRY_DELAYS_MS[attempt - 1]);
            if (!stillActive || activeAnalysisIdRef.current !== requestId) return;
          }

          const controller = new AbortController();
          abortControllerRef.current = controller;
          const timeoutId = window.setTimeout(() => controller.abort(), PER_ATTEMPT_TIMEOUT_MS);

          try {
            const response = await fetch("/api/analyze-face", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              signal: controller.signal,
              body: JSON.stringify({
                imageBase64: targetSession.imageBase64,
                mimeType: targetSession.mimeType,
                metrics: targetSession.geometric?.metrics ?? null,
                stylePreference: pref,
              }),
            });

            const data = await response.json().catch(() => ({}));
            if (activeAnalysisIdRef.current !== requestId) return;

            if (response.ok && data?.analysis) {
              const analysis = data.analysis as AiFaceAnalysis;
              setSession((prev) =>
                prev && prev.id === targetSession.id
                  ? { ...prev, aiAnalysis: analysis }
                  : prev
              );
              setManualRetryCount(0);
              setRetryCooldownSec(0);
              setAiFallbackNotice(false);
              setAiError(null);
              succeeded = true;

              logBehavior({
                category: "camera",
                section: activeSectionRef.current,
                action: `تکمیل تحلیل هوشمند: فرم ${FACE_SHAPES[analysis.primaryShape]?.nameFa ?? analysis.primaryShape}`,
                details: `اطمینان ${formatFaNumber(analysis.confidence)}٪ · سبک ${pref}${attempt > 0 ? ` · پس از ${attempt} تلاش مجدد خودکار` : ""}`,
              });

              const record: SavedScanRecord = {
                id: targetSession.id,
                createdAt: new Date().toISOString(),
                thumbnailDataUrl: targetSession.thumbnailDataUrl,
                stylePreference: pref,
                geometric: targetSession.geometric,
                aiAnalysis: analysis,
                finalShape: analysis.primaryShape,
                finalConfidence: analysis.confidence,
              };
              setHistory(saveScanRecord(record));
              return;
            }

            const errorCode = typeof data?.code === "string" ? data.code : "";
            const explicitNonRetryable = data?.retryable === false;
            const retryable =
              !explicitNonRetryable &&
              (errorCode === "OVERLOADED" ||
                errorCode === "RATE_LIMIT" ||
                errorCode === "NETWORK_ERROR" ||
                (!errorCode && isTransientStatus(response.status)));
            isOverloaded =
              errorCode === "OVERLOADED" ||
              (!errorCode && response.status === 503);

            const fallbackByStatus =
              response.status === 413
                ? "حجم تصویر بسیار زیاد است. لطفاً تصویر دیگری انتخاب کنید."
                : response.status === 503
                  ? OVERLOADED_FALLBACK_MESSAGE
                  : `خطا در برقراری ارتباط با سرویس تحلیل هوشمند (کد ${response.status}).`;

            finalMessage =
              typeof data?.error === "string" && data.error.trim().length > 0
                ? data.error
                : fallbackByStatus;

            if (!retryable || attempt === AUTO_RETRY_DELAYS_MS.length) {
              break;
            }
          } catch (err: unknown) {
            if (activeAnalysisIdRef.current !== requestId) return;
            const isTimeout = err instanceof DOMException && err.name === "AbortError";
            isOverloaded = isTimeout;
            finalMessage = isTimeout
              ? OVERLOADED_FALLBACK_MESSAGE
              : "ارتباط با سرور تحلیل هوشمند برقرار نشد. لطفاً اتصال اینترنت و وضعیت سرور را بررسی کنید.";

            if (attempt === AUTO_RETRY_DELAYS_MS.length) {
              break;
            }
          } finally {
            window.clearTimeout(timeoutId);
            if (abortControllerRef.current === controller) {
              abortControllerRef.current = null;
            }
          }
        }

        if (!succeeded && activeAnalysisIdRef.current === requestId) {
          const hasGeometric = Boolean(targetSession.geometric);
          const displayMessage =
            hasGeometric && isOverloaded ? OVERLOADED_FALLBACK_MESSAGE : finalMessage;

          setAiError(displayMessage);
          setAiFallbackNotice(hasGeometric && isOverloaded);

          const usedManualRetries = options?.nextManualRetryCount ?? 0;
          const nextCooldown =
            usedManualRetries >= MAX_MANUAL_RETRIES
              ? EXTENDED_COOLDOWN_SECONDS
              : RETRY_COOLDOWN_SECONDS;
          setRetryCooldownSec(nextCooldown);

          logBehavior({
            category: "camera",
            section: activeSectionRef.current,
            action: options?.isManualRetry
              ? `خطا در تلاش مجدد دستی (${usedManualRetries})`
              : "خطا در تحلیل هوشمند تصویر پس از تلاش خودکار",
            details: displayMessage,
          });

          if (targetSession.geometric) {
            const fallbackRecord: SavedScanRecord = {
              id: targetSession.id,
              createdAt: new Date().toISOString(),
              thumbnailDataUrl: targetSession.thumbnailDataUrl,
              stylePreference: pref,
              geometric: targetSession.geometric,
              aiAnalysis: null,
              finalShape: targetSession.geometric.primaryShape,
              finalConfidence: targetSession.geometric.confidence,
            };
            setHistory(saveScanRecord(fallbackRecord));
          }
        }
      } finally {
        if (activeAnalysisIdRef.current === requestId) {
          setIsAnalyzingAi(false);
          setAiRetryAttempt(0);
          retryLockRef.current = false;
        }
      }
    },
    []
  );

  const handleCaptureComplete = useCallback(
    (payload: CapturedFacePayload) => {
      const nextSession: ActiveSession = {
        id: `scan_${Date.now()}`,
        imageDataUrl: payload.capturedImageDataUrl,
        thumbnailDataUrl: payload.thumbnailDataUrl,
        imageBase64: payload.imageBase64,
        mimeType: payload.mimeType,
        geometric: payload.geometric,
        aiAnalysis: null,
      };
      logBehavior({
        category: "camera",
        section: ALL_SECTION_LABELS.scan,
        action: "آماده‌سازی تصویر و ارسال به تحلیل هوشمند",
        details: payload.geometric
          ? `تشخیص هندسی اولیه: ${FACE_SHAPES[payload.geometric.primaryShape].nameFa} (${formatFaNumber(payload.geometric.confidence)}٪)`
          : "بدون داده لندمارک هندسی",
      });
      setManualRetryCount(0);
      setRetryCooldownSec(0);
      setAiFallbackNotice(false);
      setAiRetryAttempt(0);
      setSession(nextSession);
      setActiveTab("report");
      runServerAiAnalysis(nextSession, stylePreference);
    },
    [runServerAiAnalysis, stylePreference]
  );

  const handleChangeStyleAndReanalyze = (pref: StylePreference) => {
    setStylePreference(pref);
    logBehavior({
      category: "interaction",
      section: activeSectionRef.current,
      action: `تغییر سبک تحلیل به «${pref === "male" ? "مردانه" : pref === "female" ? "زنانه" : "عمومی"}»`,
    });
    // Avoid hammering the API while in overload/cooldown; geometric recommendations update immediately
    if (session && session.imageBase64 && !aiError && retryCooldownSec === 0 && !isAnalyzingAi) {
      runServerAiAnalysis(session, pref);
    }
  };

  const handleRetryAi = () => {
    if (
      !session ||
      !session.imageBase64 ||
      isAnalyzingAi ||
      retryCooldownSec > 0 ||
      retryLockRef.current
    ) {
      return;
    }
    retryLockRef.current = true;
    const nextCount = manualRetryCount + 1;
    setManualRetryCount(nextCount);
    logBehavior({
      category: "interaction",
      section: activeSectionRef.current,
      action: `تلاش مجدد دستی کاربر (شماره ${formatFaNumber(nextCount)})`,
    });
    runServerAiAnalysis(session, stylePreference, {
      isManualRetry: true,
      nextManualRetryCount: nextCount,
    });
  };

  const handleSelectHistoryRecord = (record: SavedScanRecord) => {
    const base64 = record.thumbnailDataUrl.includes(",")
      ? record.thumbnailDataUrl.split(",")[1]
      : "";
    logBehavior({
      category: "history",
      section: ALL_SECTION_LABELS.library,
      action: `مشاهده اسکن ذخیره‌شده (${FACE_SHAPES[record.finalShape].nameFa})`,
      details: `تاریخ ثبت: ${record.createdAt}`,
    });
    activeAnalysisIdRef.current += 1;
    abortControllerRef.current?.abort();
    setIsAnalyzingAi(false);
    setAiRetryAttempt(0);
    setManualRetryCount(0);
    setRetryCooldownSec(0);
    setAiFallbackNotice(false);
    setStylePreference(record.stylePreference);
    setSession({
      id: record.id,
      imageDataUrl: record.thumbnailDataUrl,
      thumbnailDataUrl: record.thumbnailDataUrl,
      imageBase64: base64,
      mimeType: "image/jpeg",
      geometric: record.geometric,
      aiAnalysis: record.aiAnalysis,
    });
    setAiError(null);
    setActiveTab("report");
  };

  const handleDeleteHistory = (id: string) => {
    logBehavior({
      category: "history",
      section: ALL_SECTION_LABELS.library,
      action: "حذف یک رکورد از تاریخچه اسکن",
      details: id,
    });
    setHistory(deleteScanRecord(id));
  };

  const handleClearHistory = () => {
    logBehavior({
      category: "history",
      section: ALL_SECTION_LABELS.library,
      action: "پاک‌سازی کامل تاریخچه اسکن‌ها",
      details: `${formatFaNumber(history.length)} رکورد حذف شد`,
    });
    clearScanHistory();
    setHistory([]);
  };

  const latestShape =
    session?.aiAnalysis?.primaryShape ??
    session?.geometric?.primaryShape ??
    history[0]?.finalShape ??
    null;

  const latestMetrics =
    session?.geometric?.metrics ?? history[0]?.geometric?.metrics ?? null;

  const latestAiBeardGuide =
    session?.aiAnalysis?.beardGuide ?? history[0]?.aiAnalysis?.beardGuide ?? null;

  const latestAiGlassesGuide =
    session?.aiAnalysis?.glassesGuide ?? history[0]?.aiAnalysis?.glassesGuide ?? null;

  const baseNavItems: { id: ActiveTab; label: string; mobileLabel: string; icon: typeof Camera }[] = [
    { id: "scan", label: "اسکن دوربین", mobileLabel: "دوربین", icon: Camera },
    { id: "report", label: "نتیجه تحلیل", mobileLabel: "نتیجه", icon: FileBarChart2 },
    { id: "glasses", label: "راهنمای عینک", mobileLabel: "عینک", icon: Glasses },
    { id: "beards", label: "ریش و مو", mobileLabel: "ریش و مو", icon: Scissors },
    { id: "library", label: "اطلس و تاریخچه", mobileLabel: "اطلس", icon: BookOpen },
  ];

  // Admin Console tab ONLY appears after verified admin login
  const navItems = adminToken
    ? [
        ...baseNavItems,
        { id: "console" as const, label: "کنسول ادمین", mobileLabel: "ادمین", icon: Terminal },
      ]
    : baseNavItems;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F5] text-[#141513]">
      {/* Desktop Top Bar (Strict 3-zone contract) & Compact Mobile Top Bar */}
      <header className="sticky top-0 z-30 h-[52px] md:h-16 bg-[#F7F7F5]/92 backdrop-blur-md border-b border-[#E5E5E0]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
          {/* Zone 1: Brand wordmark (5 rapid clicks/taps opens admin access cleanly without cluttering UI) */}
          <button
            type="button"
            data-log-ignore="true"
            onClick={handleBrandTap}
            className="min-h-[44px] px-2 -mx-2 inline-flex items-center text-lg md:text-xl font-extrabold tracking-tight text-[#141513] whitespace-nowrap shrink-0 cursor-pointer select-none"
          >
            رخ‌سنج
          </button>

          {/* Zone 2: Clean single-line text nav links (Desktop) */}
          <nav
            aria-label="ناوبری اصلی"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#575854]"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-log-ignore={item.id === "console" ? "true" : undefined}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? "text-[#141513] font-semibold border-[#0F5C4D]"
                      : "border-transparent hover:text-[#141513]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action (Install Mobile App if not installed, else New Scan) */}
          <div className="flex items-center shrink-0">
            {!isInstalled ? (
              <button
                type="button"
                onClick={() => setInstallSheetOpen(true)}
                className="min-h-[40px] px-3.5 sm:px-4 py-1.5 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>نصب نسخه موبایل</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab("scan")}
                className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                اسکن جدید
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area (Leaves bottom clearance on mobile for thumb nav) */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-24 md:pb-12">
        {activeTab === "scan" && (
          <CameraScanner
            stylePreference={stylePreference}
            onStylePreferenceChange={setStylePreference}
            onCaptureComplete={handleCaptureComplete}
            isAnalyzingExternal={isAnalyzingAi}
          />
        )}

        {activeTab === "report" && (
          <AnalysisReport
            imageDataUrl={session?.imageDataUrl ?? null}
            geometric={session?.geometric ?? null}
            aiAnalysis={session?.aiAnalysis ?? null}
            isAnalyzingAi={isAnalyzingAi}
            aiError={aiError}
            aiFallbackNotice={aiFallbackNotice}
            aiRetryAttempt={aiRetryAttempt}
            retryCooldownSec={retryCooldownSec}
            manualRetryCount={manualRetryCount}
            maxManualRetries={MAX_MANUAL_RETRIES}
            stylePreference={stylePreference}
            onChangeStyleAndReanalyze={handleChangeStyleAndReanalyze}
            onRetryAi={handleRetryAi}
            onStartNewScan={() => setActiveTab("scan")}
            onOpenBeardAdvisor={() => {
              setGroomingSubTab("beard");
              setActiveTab("beards");
            }}
            onOpenGlassesAdvisor={() => setActiveTab("glasses")}
            onOpenHairAdvisor={() => {
              setGroomingSubTab("hair");
              setActiveTab("beards");
            }}
          />
        )}

        {activeTab === "glasses" && (
          <GlassesAdvisor
            detectedShape={latestShape}
            aiGlassesGuide={latestAiGlassesGuide}
            userImageDataUrl={session?.imageDataUrl ?? null}
            userKeypoints={session?.geometric?.keypoints ?? null}
            onStartScan={() => setActiveTab("scan")}
          />
        )}

        {activeTab === "beards" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div
                role="tablist"
                aria-label="بخش مدل‌های ریش و مو"
                className="inline-grid grid-cols-2 gap-1 p-1 bg-[#E9E9E4] rounded-xl"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={groomingSubTab === "beard"}
                  onClick={() => {
                    setGroomingSubTab("beard");
                    logBehavior({
                      category: "navigation",
                      section: ALL_SECTION_LABELS.beards,
                      action: "تغییر زیرتب به مدل‌های ریش",
                    });
                  }}
                  className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    groomingSubTab === "beard"
                      ? "bg-white text-[#141513] shadow-xs"
                      : "text-[#575854] hover:text-[#141513]"
                  }`}
                >
                  مدل‌های ریش (۱۸)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={groomingSubTab === "hair"}
                  onClick={() => {
                    setGroomingSubTab("hair");
                    logBehavior({
                      category: "navigation",
                      section: ALL_SECTION_LABELS.beards,
                      action: "تغییر زیرتب به مدل‌های مو",
                    });
                  }}
                  className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    groomingSubTab === "hair"
                      ? "bg-white text-[#141513] shadow-xs"
                      : "text-[#575854] hover:text-[#141513]"
                  }`}
                >
                  مدل‌های مو (۱۸)
                </button>
              </div>
            </div>

            {groomingSubTab === "beard" ? (
              <BeardAdvisor
                detectedShape={latestShape}
                aiBeardGuide={latestAiBeardGuide}
                onStartScan={() => setActiveTab("scan")}
              />
            ) : (
              <HairStyleAdvisor
                detectedShape={latestShape}
                stylePreference={stylePreference}
                onStartScan={() => setActiveTab("scan")}
              />
            )}
          </div>
        )}

        {activeTab === "library" && (
          <div className="space-y-6">
            {/* Clean segmented switcher between Face Shape Atlas & Scan History */}
            <div className="flex items-center justify-between gap-4">
              <div
                role="tablist"
                aria-label="بخش اطلس و تاریخچه"
                className="inline-grid grid-cols-2 gap-1 p-1 bg-[#E9E9E4] rounded-xl"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={librarySubTab === "atlas"}
                  onClick={() => {
                    setLibrarySubTab("atlas");
                    logBehavior({
                      category: "navigation",
                      section: ALL_SECTION_LABELS.library,
                      action: "تغییر زیرتب به اطلس ۷ فرم صورت",
                    });
                  }}
                  className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    librarySubTab === "atlas"
                      ? "bg-white text-[#141513] shadow-xs"
                      : "text-[#575854] hover:text-[#141513]"
                  }`}
                >
                  اطلس ۷ فرم صورت
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={librarySubTab === "history"}
                  onClick={() => {
                    setLibrarySubTab("history");
                    logBehavior({
                      category: "navigation",
                      section: ALL_SECTION_LABELS.library,
                      action: "تغییر زیرتب به تاریخچه اسکن‌ها",
                    });
                  }}
                  className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    librarySubTab === "history"
                      ? "bg-white text-[#141513] shadow-xs"
                      : "text-[#575854] hover:text-[#141513]"
                  }`}
                >
                  تاریخچه اسکن‌ها
                </button>
              </div>
            </div>

            {librarySubTab === "atlas" ? (
              <ShapeAtlas
                detectedShape={latestShape}
                userMetrics={latestMetrics}
                onExploreGlasses={() => setActiveTab("glasses")}
                onExploreBeards={() => setActiveTab("beards")}
              />
            ) : (
              <ScanHistory
                records={history}
                onSelectRecord={handleSelectHistoryRecord}
                onDeleteRecord={handleDeleteHistory}
                onClearAll={handleClearHistory}
                onStartNewScan={() => setActiveTab("scan")}
              />
            )}
          </div>
        )}

        {activeTab === "console" && adminToken && (
          <BehaviorConsole
            adminToken={adminToken}
            knownSections={KNOWN_VISITOR_SECTIONS}
            onLogout={handleAdminLogout}
            onSessionExpired={handleAdminSessionExpired}
          />
        )}
      </main>

      {/* Mobile Fixed Thumb-Zone Bottom Tab Bar */}
      <nav
        aria-label="ناوبری موبایل"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E5E5E0] pb-safe"
      >
        <div className={`grid h-14 ${adminToken ? "grid-cols-6" : "grid-cols-5"}`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-log-ignore={item.id === "console" ? "true" : undefined}
                aria-current={active ? "page" : undefined}
                onClick={() => setActiveTab(item.id)}
                className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active ? "text-[#0F5C4D]" : "text-[#6B6D67]"
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-3 h-[2.5px] rounded-b-full bg-[#0F5C4D]"
                  />
                )}
                <Icon className={`w-5 h-5 ${active ? "stroke-[2.3]" : "stroke-[1.75]"}`} />
                <span className={`text-[11px] whitespace-nowrap ${active ? "font-semibold" : "font-medium"}`}>
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Admin Authentication Gate Modal */}
      <AdminAuthModal
        open={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        onAuthenticated={handleAdminAuthenticated}
      />

      {/* Mobile PWA Install Sheet & Offline Connectivity Indicator */}
      <MobileInstallSheet
        open={installSheetOpen}
        onClose={() => setInstallSheetOpen(false)}
      />
      <OfflineIndicator />
    </div>
  );
}
