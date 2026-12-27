import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Camera,
  ChevronDown,
  Download,
  FileBarChart2,
  Glasses,
  Scissors,
  Terminal,
  X,
} from "lucide-react";
import {
  AiFaceAnalysis,
  GeometricAssessment,
  SavedScanRecord,
  StylePreference,
  UserProfile,
  isChildUser,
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
import { ActiveProfileBar } from "./components/ActiveProfileBar";
import { QuickShapeModal } from "./components/QuickShapeModal";
import { MobileInstallSheet, OfflineIndicator } from "./components/MobileInstallModal";
import { usePWAInstall } from "./hooks/usePWAInstall";
import {
  clearManualShape,
  clearScanHistory,
  deleteScanRecord,
  loadManualShape,
  loadScanHistory,
  loadStylePreference,
  loadUserProfile,
  saveManualShape,
  saveScanRecord,
  saveStylePreference,
  saveUserProfile,
} from "./lib/storage";
import {
  getScrollMetrics,
  getViewportInfo,
  logBehavior,
  reportPwaInstallOnce,
} from "./lib/behaviorLogger";
import { FaceShapeId } from "./types/face";
import { FACE_SHAPES, formatFaNumber } from "./data/faceShapes";
import {
  buildJsonLdGraph,
  DEFAULT_SOCIAL_IMAGE_PATH,
  getPathForAppState,
  getSeoRouteByPath,
  normalizePathname,
  SITE_LOCALE,
  SITE_NAME,
} from "./data/seoRoutes";
import { SeoContentSection } from "./components/SeoContentSection";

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

const AUTO_RETRY_DELAYS_MS = [2000] as const;
const PER_ATTEMPT_TIMEOUT_MS = 35_000;
const RETRY_COOLDOWN_SECONDS = 8;
const EXTENDED_COOLDOWN_SECONDS = 30;
const MAX_MANUAL_RETRIES = 3;
const OVERLOADED_FALLBACK_MESSAGE =
  "سرویس تحلیل هوشمند موقتاً شلوغ است؛ اما تحلیل دقیق هندسی چهره شما آماده است.";

export default function App() {
  const initialRoute =
    typeof window !== "undefined" ? getSeoRouteByPath(window.location.pathname) : getSeoRouteByPath("/");

  const [activeTab, setActiveTab] = useState<ActiveTab>(
    initialRoute.tab === "console" ? "scan" : initialRoute.tab
  );
  const [librarySubTab, setLibrarySubTab] = useState<LibrarySubTab>(
    initialRoute.librarySubTab ?? "atlas"
  );
  const [groomingSubTab, setGroomingSubTab] = useState<GroomingSubTab>(
    initialRoute.groomingSubTab ?? "beard"
  );
  const [atlasShape, setAtlasShape] = useState<FaceShapeId>(initialRoute.shapeId ?? "oval");
  const [isAtlasHub, setIsAtlasHub] = useState<boolean>(initialRoute.path === "/face-shapes");
  const [stylePreference, setStylePreferenceState] = useState<StylePreference>(() =>
    typeof window !== "undefined" ? loadStylePreference() : "neutral"
  );
  const [userProfile, setUserProfileState] = useState<UserProfile | null>(() =>
    typeof window !== "undefined" ? loadUserProfile() : null
  );
  const [manualShape, setManualShape] = useState<FaceShapeId | null>(() =>
    typeof window !== "undefined" ? loadManualShape() : null
  );
  const [isDetectingGeometry, setIsDetectingGeometry] = useState(false);
  const [quickPickerOpen, setQuickPickerOpen] = useState(false);
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [isAnalyzingAi, setIsAnalyzingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiFallbackNotice, setAiFallbackNotice] = useState(false);
  const [aiRetryAttempt, setAiRetryAttempt] = useState(0);
  const [retryCooldownSec, setRetryCooldownSec] = useState(0);
  const [manualRetryCount, setManualRetryCount] = useState(0);
  const [history, setHistory] = useState<SavedScanRecord[]>([]);
  const [installSheetOpen, setInstallSheetOpen] = useState(false);
  const [archiveMenuOpen, setArchiveMenuOpen] = useState(false);

  const setStylePreference = useCallback((pref: StylePreference) => {
    setStylePreferenceState(pref);
    saveStylePreference(pref);
  }, []);

  const handleUserProfileChange = useCallback(
    (profile: UserProfile) => {
      setUserProfileState(profile);
      saveUserProfile(profile);
      setStylePreferenceState(profile.gender);
      saveStylePreference(profile.gender);
    },
    []
  );

  const handleSavePhone = useCallback((phone: string) => {
    setUserProfileState((prev) => {
      const next: UserProfile = prev
        ? { ...prev, phone }
        : { name: "کاربر رخ‌سنج", age: 25, gender: "male", phone };
      if (prev) saveUserProfile(next);
      return prev ? next : prev;
    });
  }, []);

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

  // Apply route state from a pathname (used for popstate & internal SEO links)
  const applyRoutePath = useCallback(
    (path: string, push = true) => {
      const target = getSeoRouteByPath(path);
      if (target.tab === "console") {
        if (adminToken) {
          setActiveTab("console");
        } else {
          setAdminModalOpen(true);
        }
        return;
      }
      setActiveTab(target.tab);
      if (target.groomingSubTab) setGroomingSubTab(target.groomingSubTab);
      if (target.librarySubTab) setLibrarySubTab(target.librarySubTab);
      if (target.path === "/face-shapes") {
        setIsAtlasHub(true);
      } else if (target.shapeId) {
        setIsAtlasHub(false);
        setAtlasShape(target.shapeId);
      }
      if (push && typeof window !== "undefined") {
        const nextUrl = target.path;
        if (normalizePathname(window.location.pathname) !== nextUrl) {
          window.history.pushState({}, "", nextUrl);
        }
      }
    },
    [adminToken]
  );

  // Listen to browser Back/Forward navigation
  useEffect(() => {
    const handlePopState = () => {
      applyRoutePath(window.location.pathname, false);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [applyRoutePath]);

  // Synchronize clean URL, <title>, meta description, canonical, OpenGraph, Twitter, and JSON-LD
  const currentSeoPath = getPathForAppState(
    activeTab,
    groomingSubTab,
    librarySubTab,
    activeTab === "library" && librarySubTab === "atlas" && !isAtlasHub ? atlasShape : null
  );
  const activeSeoRoute = getSeoRouteByPath(currentSeoPath);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Keep browser address bar aligned with the active view without breaking admin modal entry
    if (!adminModalOpen) {
      const currentBrowserPath = normalizePathname(window.location.pathname);
      if (currentBrowserPath !== currentSeoPath && currentBrowserPath !== "/admin") {
        window.history.replaceState({}, "", currentSeoPath);
      }
    }

    const origin = window.location.origin;
    const effectiveRoute = activeSeoRoute;
    const canonicalUrl = `${origin}${effectiveRoute.path}`;
    const imageUrl = `${origin}${DEFAULT_SOCIAL_IMAGE_PATH}`;

    document.title = effectiveRoute.title;

    const upsertMeta = (attr: "name" | "property", key: string, content: string) => {
      let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };

    upsertMeta("name", "description", effectiveRoute.description);
    upsertMeta("name", "robots", effectiveRoute.noindex ? "noindex, follow" : "index, follow");
    upsertMeta("property", "og:site_name", SITE_NAME);
    upsertMeta("property", "og:locale", SITE_LOCALE);
    upsertMeta("property", "og:type", "website");
    upsertMeta("property", "og:url", canonicalUrl);
    upsertMeta("property", "og:title", effectiveRoute.title);
    upsertMeta("property", "og:description", effectiveRoute.description);
    upsertMeta("property", "og:image", imageUrl);
    upsertMeta("name", "twitter:card", "summary");
    upsertMeta("name", "twitter:title", effectiveRoute.title);
    upsertMeta("name", "twitter:description", effectiveRoute.description);
    upsertMeta("name", "twitter:image", imageUrl);

    let canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement("link");
      canonicalEl.setAttribute("rel", "canonical");
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute("href", canonicalUrl);

    // Replace JSON-LD scripts cleanly with current route schema
    document.querySelectorAll('script[type="application/ld+json"]').forEach((node) => node.remove());
    const graph = buildJsonLdGraph(effectiveRoute, origin);
    graph.forEach((obj) => {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(obj);
      document.head.appendChild(script);
    });
  }, [activeTab, adminModalOpen, currentSeoPath, librarySubTab]);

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
                userProfile: userProfile
                  ? {
                      name: userProfile.name,
                      age: userProfile.age,
                      gender: userProfile.gender,
                    }
                  : null,
                hairTexture: userProfile?.hairTexture ?? null,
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

              const existingStored = loadScanHistory().find((item) => item.id === targetSession.id);
              const mergedGeometric = existingStored?.geometric ?? targetSession.geometric;
              const record: SavedScanRecord = {
                id: targetSession.id,
                createdAt: existingStored?.createdAt ?? new Date().toISOString(),
                thumbnailDataUrl: targetSession.thumbnailDataUrl,
                stylePreference: pref,
                geometric: mergedGeometric,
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
    [userProfile]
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
          : payload.geometricPromise
            ? "انتقال فوری به گزارش · تشخیص هندسی در پس‌زمینه"
            : "بدون داده لندمارک هندسی",
      });
      // A real scan supersedes any earlier manual quick-pick shape
      clearManualShape();
      setManualShape(null);
      setManualRetryCount(0);
      setRetryCooldownSec(0);
      setAiFallbackNotice(false);
      setAiRetryAttempt(0);
      setSession(nextSession);
      setActiveTab("report");
      window.history.pushState({}, "", "/report");

      // Immediately persist scan record if geometric assessment is already ready
      // so refreshing the browser during the Gemini request never loses the scan.
      if (payload.geometric) {
        setIsDetectingGeometry(false);
        const initialRecord: SavedScanRecord = {
          id: nextSession.id,
          createdAt: new Date().toISOString(),
          thumbnailDataUrl: nextSession.thumbnailDataUrl,
          stylePreference,
          geometric: payload.geometric,
          aiAnalysis: null,
          finalShape: payload.geometric.primaryShape,
          finalConfidence: payload.geometric.confidence,
        };
        setHistory(saveScanRecord(initialRecord));
        void runServerAiAnalysis(nextSession, stylePreference);
        return;
      }

      if (payload.geometricPromise) {
        setIsDetectingGeometry(true);
        // Kick off AI in parallel OR merge cleanly when geometric resolves
        void runServerAiAnalysis(nextSession, stylePreference);
        void payload.geometricPromise.then((geom) => {
          setIsDetectingGeometry(false);
          if (!geom) return;
          setSession((prev) =>
            prev && prev.id === nextSession.id ? { ...prev, geometric: geom } : prev
          );
          const existing = loadScanHistory().find((item) => item.id === nextSession.id);
          const existingAi = existing?.aiAnalysis ?? null;
          const mergedRecord: SavedScanRecord = {
            id: nextSession.id,
            createdAt: existing?.createdAt ?? new Date().toISOString(),
            thumbnailDataUrl: nextSession.thumbnailDataUrl,
            stylePreference,
            geometric: geom,
            aiAnalysis: existingAi,
            finalShape: existingAi?.primaryShape ?? geom.primaryShape,
            finalConfidence: existingAi?.confidence ?? geom.confidence,
          };
          setHistory(saveScanRecord(mergedRecord));
        });
        return;
      }

      setIsDetectingGeometry(false);
      void runServerAiAnalysis(nextSession, stylePreference);
    },
    [runServerAiAnalysis, stylePreference]
  );

  const handleQuickShapeSelect = useCallback(
    (shapeId: FaceShapeId, pref: StylePreference) => {
      setStylePreference(pref);
      saveManualShape(shapeId);
      setManualShape(shapeId);
      setSession(null);
      setAiError(null);
      setAiFallbackNotice(false);
      setIsAnalyzingAi(false);
      setIsDetectingGeometry(false);
      logBehavior({
        category: "navigation",
        section: ALL_SECTION_LABELS.scan,
        action: `انتخاب سریع فرم صورت بدون دوربین (${FACE_SHAPES[shapeId].nameFa})`,
        details: `سبک ${pref}`,
      });
      setActiveTab("report");
      window.history.pushState({}, "", "/report");
    },
    [setStylePreference]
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
    manualShape ??
    history[0]?.finalShape ??
    null;

  const latestMetrics =
    session?.geometric?.metrics ?? history[0]?.geometric?.metrics ?? null;

  const latestAiBeardGuide =
    session?.aiAnalysis?.beardGuide ?? history[0]?.aiAnalysis?.beardGuide ?? null;

  const latestAiGlassesGuide =
    session?.aiAnalysis?.glassesGuide ?? history[0]?.aiAnalysis?.glassesGuide ?? null;

  const hideBeardArchive =
    isChildUser(userProfile) ||
    (userProfile?.gender ? userProfile.gender === "female" : stylePreference === "female");

  const archiveLinks = [
    { href: "/glasses-guide", label: "راهنمای عینک", desc: "فریم‌های منتخب و آرشیو", icon: Glasses },
    { href: "/hairstyles", label: "مدل‌های مو", desc: "مدل‌های متناسب با فرم صورت", icon: Scissors },
    ...(!hideBeardArchive
      ? [{ href: "/beard-styles", label: "مدل‌های ریش", desc: "الگوهای ریش و خط‌اندازی", icon: Scissors }]
      : []),
    { href: "/face-shapes", label: "اطلس ۷ فرم صورت", desc: "مقایسه تصویری فرم‌ها", icon: BookOpen },
    { href: "/history", label: "تاریخچه اسکن‌ها", desc: "نتایج ذخیره‌شده روی دستگاه", icon: FileBarChart2 },
  ];

  const isArchiveActive = activeTab === "glasses" || activeTab === "beards" || activeTab === "library";

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F1] text-[#161715]">
      {/* Desktop Top Bar (Calm 3-zone header: Brand · 3 focused links · Install/New Scan) */}
      <header className="sticky top-0 z-30 h-[56px] md:h-[68px] bg-[#F6F5F1]/92 backdrop-blur-lg border-b border-[#E4E0D8]/90">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
          {/* Zone 1: Brand mark + wordmark (5 rapid clicks/taps opens admin access cleanly without cluttering UI) */}
          <a
            href="/"
            data-log-ignore="true"
            onClick={(e) => {
              e.preventDefault();
              handleBrandTap();
            }}
            className="min-h-[44px] px-2 -mx-2 inline-flex items-center gap-2.5 text-lg md:text-xl font-extrabold tracking-tight text-[#161715] whitespace-nowrap shrink-0 cursor-pointer select-none group"
          >
            <img
              src="/icon.svg"
              alt=""
              aria-hidden="true"
              className="w-7 h-7 md:w-8 md:h-8 rounded-lg shadow-xs transition-transform duration-200 group-hover:scale-[1.04]"
            />
            <span>رخ‌سنج</span>
          </a>

          {/* Zone 2: Calm 3-item Desktop Navigation */}
          <nav
            aria-label="ناوبری اصلی"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#555650] relative"
          >
            <a
              href="/"
              aria-current={activeTab === "scan" ? "page" : undefined}
              onClick={(e) => {
                e.preventDefault();
                setArchiveMenuOpen(false);
                applyRoutePath("/", true);
              }}
              className={`relative py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === "scan" ? "text-[#161715] font-semibold" : "hover:text-[#161715]"
              }`}
            >
              اسکن چهره
              {activeTab === "scan" && (
                <span aria-hidden="true" className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#0F5C4D]" />
              )}
            </a>

            <a
              href="/report"
              aria-current={activeTab === "report" ? "page" : undefined}
              onClick={(e) => {
                e.preventDefault();
                setArchiveMenuOpen(false);
                applyRoutePath("/report", true);
              }}
              className={`relative py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === "report" ? "text-[#161715] font-semibold" : "hover:text-[#161715]"
              }`}
            >
              نتیجه من
              {activeTab === "report" && (
                <span aria-hidden="true" className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#0F5C4D]" />
              )}
            </a>

            <div className="relative">
              <button
                type="button"
                aria-expanded={archiveMenuOpen}
                onClick={() => setArchiveMenuOpen((v) => !v)}
                className={`relative py-2 inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isArchiveActive ? "text-[#161715] font-semibold" : "hover:text-[#161715]"
                }`}
              >
                <span>آرشیو مدل‌ها</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${archiveMenuOpen ? "rotate-180" : ""}`} />
                {isArchiveActive && (
                  <span aria-hidden="true" className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#0F5C4D]" />
                )}
              </button>

              {archiveMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    aria-hidden="true"
                    onClick={() => setArchiveMenuOpen(false)}
                  />
                  <div className="absolute top-full left-0 mt-2 w-64 rounded-2xl bg-white border border-[#E4E0D8] shadow-xl p-2 z-50 space-y-0.5">
                    {archiveLinks.map((item) => {
                      const Icon = item.icon;
                      return (
                        <a
                          key={item.href}
                          href={item.href}
                          onClick={(e) => {
                            e.preventDefault();
                            setArchiveMenuOpen(false);
                            applyRoutePath(item.href, true);
                          }}
                          className="flex items-start gap-2.5 p-2.5 rounded-xl hover:bg-[#F6F5F1] transition-colors cursor-pointer"
                        >
                          <div className="w-8 h-8 rounded-lg bg-[#EDF4F2] text-[#0F5C4D] flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#161715]">{item.label}</div>
                            <div className="text-[11px] text-[#75766F] truncate">{item.desc}</div>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {adminToken && (
              <a
                href="/admin"
                data-log-ignore="true"
                onClick={(e) => {
                  e.preventDefault();
                  setArchiveMenuOpen(false);
                  setActiveTab("console");
                }}
                className={`relative py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === "console" ? "text-[#161715] font-semibold" : "hover:text-[#161715]"
                }`}
              >
                ادمین
              </a>
            )}
          </nav>

          {/* Zone 3: Single primary action (Install Mobile App if not installed, else New Scan) */}
          <div className="flex items-center shrink-0">
            {!isInstalled ? (
              <button
                type="button"
                onClick={() => setInstallSheetOpen(true)}
                className="min-h-[40px] px-3.5 sm:px-4 py-1.5 rounded-xl bg-[#0F5C4D] hover:bg-[#126D5B] active:scale-[0.98] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-xs transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>نصب نسخه موبایل</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab("scan")}
                className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#0F5C4D] hover:bg-[#126D5B] active:scale-[0.98] text-white text-xs sm:text-sm font-semibold shadow-xs transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                اسکن جدید
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area (Leaves bottom clearance on mobile for thumb nav) */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-24 md:pb-14">
        {activeTab === "scan" && (
          <CameraScanner
            stylePreference={stylePreference}
            onStylePreferenceChange={setStylePreference}
            userProfile={userProfile}
            onUserProfileChange={handleUserProfileChange}
            onCaptureComplete={handleCaptureComplete}
            onQuickShapeSelect={handleQuickShapeSelect}
            isAnalyzingExternal={isAnalyzingAi}
            onNavigate={(path) => applyRoutePath(path, true)}
          />
        )}

        {activeTab === "report" && (
          <AnalysisReport
            imageDataUrl={session?.imageDataUrl ?? null}
            geometric={session?.geometric ?? null}
            aiAnalysis={session?.aiAnalysis ?? null}
            manualShape={manualShape}
            isDetectingGeometry={isDetectingGeometry}
            isAnalyzingAi={isAnalyzingAi}
            aiError={aiError}
            aiFallbackNotice={aiFallbackNotice}
            aiRetryAttempt={aiRetryAttempt}
            retryCooldownSec={retryCooldownSec}
            manualRetryCount={manualRetryCount}
            maxManualRetries={MAX_MANUAL_RETRIES}
            stylePreference={stylePreference}
            userProfile={userProfile}
            onUserProfileChange={handleUserProfileChange}
            onSavePhone={handleSavePhone}
            onChangeStyleAndReanalyze={handleChangeStyleAndReanalyze}
            onRetryAi={handleRetryAi}
            onStartNewScan={() => setActiveTab("scan")}
            onOpenQuickPicker={() => setQuickPickerOpen(true)}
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
          <div className="space-y-4">
            <ActiveProfileBar
              shape={latestShape}
              stylePreference={stylePreference}
              userProfile={userProfile}
              onOpenReport={() => applyRoutePath("/report")}
              onStartScan={() => applyRoutePath("/")}
            />
            <GlassesAdvisor
              detectedShape={latestShape}
              aiGlassesGuide={latestAiGlassesGuide}
              userImageDataUrl={session?.imageDataUrl ?? null}
              userKeypoints={session?.geometric?.keypoints ?? null}
              onStartScan={() => setActiveTab("scan")}
            />
          </div>
        )}

        {activeTab === "beards" && (
          <div className="space-y-5 animate-atelier-in">
            <ActiveProfileBar
              shape={latestShape}
              stylePreference={stylePreference}
              userProfile={userProfile}
              onOpenReport={() => applyRoutePath("/report")}
              onStartScan={() => applyRoutePath("/")}
            />
            <div className="flex items-center justify-between gap-4">
              <div
                role="tablist"
                aria-label="بخش مدل‌های ریش و مو"
                className="inline-grid grid-cols-2 gap-1 p-1 bg-[#EAE6DE] rounded-xl"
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
                  className={`min-h-[40px] px-4 sm:px-5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    groomingSubTab === "beard"
                      ? "bg-white text-[#161715] shadow-xs"
                      : "text-[#555650] hover:text-[#161715]"
                  }`}
                >
                  مدل‌های ریش (۳۰)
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
                  className={`min-h-[40px] px-4 sm:px-5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    groomingSubTab === "hair"
                      ? "bg-white text-[#161715] shadow-xs"
                      : "text-[#555650] hover:text-[#161715]"
                  }`}
                >
                  مدل‌های مو (۳۶)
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
                userProfile={userProfile}
                metrics={session?.geometric?.metrics ?? null}
                onStartScan={() => setActiveTab("scan")}
              />
            )}
          </div>
        )}

        {activeTab === "library" && (
          <div className="space-y-5 animate-atelier-in">
            <ActiveProfileBar
              shape={latestShape}
              stylePreference={stylePreference}
              userProfile={userProfile}
              onOpenReport={() => applyRoutePath("/report")}
              onStartScan={() => applyRoutePath("/")}
            />
            {/* Clean segmented switcher between Face Shape Atlas & Scan History */}
            <div className="flex items-center justify-between gap-4">
              <div
                role="tablist"
                aria-label="بخش اطلس و تاریخچه"
                className="inline-grid grid-cols-2 gap-1 p-1 bg-[#EAE6DE] rounded-xl"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={librarySubTab === "atlas"}
                  onClick={() => {
                    setIsAtlasHub(true);
                    setLibrarySubTab("atlas");
                    logBehavior({
                      category: "navigation",
                      section: ALL_SECTION_LABELS.library,
                      action: "تغییر زیرتب به اطلس ۷ فرم صورت",
                    });
                  }}
                  className={`min-h-[40px] px-4 sm:px-5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    librarySubTab === "atlas"
                      ? "bg-white text-[#161715] shadow-xs"
                      : "text-[#555650] hover:text-[#161715]"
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
                  className={`min-h-[40px] px-4 sm:px-5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    librarySubTab === "history"
                      ? "bg-white text-[#161715] shadow-xs"
                      : "text-[#555650] hover:text-[#161715]"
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
                selectedShape={atlasShape}
                onSelectShape={(shapeId) => {
                  setIsAtlasHub(false);
                  setAtlasShape(shapeId);
                  window.history.pushState({}, "", `/face-shapes/${shapeId}`);
                }}
                onExploreGlasses={() => applyRoutePath("/glasses-guide")}
                onExploreBeards={() => applyRoutePath("/beard-styles")}
                onExploreHairstyles={() => applyRoutePath("/hairstyles")}
              />
            ) : (
              <ScanHistory
                records={history}
                manualShape={manualShape}
                onOpenReport={() => applyRoutePath("/report", true)}
                onSelectRecord={handleSelectHistoryRecord}
                onDeleteRecord={handleDeleteHistory}
                onClearAll={handleClearHistory}
                onStartNewScan={() => applyRoutePath("/")}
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

        {/* Crawlable Editorial SEO Guide, FAQPage Accordion & Internal Links */}
        {activeTab !== "console" && (
          <SeoContentSection
            route={activeSeoRoute}
            onNavigate={(path) => applyRoutePath(path, true)}
          />
        )}
      </main>

      {/* Mobile Fixed Thumb-Zone Bottom Tab Bar (Calm 3 focused actions) */}
      <nav
        aria-label="ناوبری موبایل"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-lg border-t border-[#E4E0D8] pb-safe shadow-[0_-4px_20px_-10px_rgba(22,23,21,0.1)]"
      >
        <div className={`grid h-[60px] ${adminToken ? "grid-cols-4" : "grid-cols-3"}`}>
          <a
            href="/"
            aria-current={activeTab === "scan" ? "page" : undefined}
            onClick={(e) => {
              e.preventDefault();
              setArchiveMenuOpen(false);
              applyRoutePath("/", true);
            }}
            className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              activeTab === "scan" ? "text-[#0F5C4D]" : "text-[#6B6D67]"
            }`}
          >
            {activeTab === "scan" && (
              <span aria-hidden="true" className="absolute top-0 inset-x-5 h-[2.5px] rounded-b-full bg-[#0F5C4D]" />
            )}
            <Camera className={`w-5 h-5 ${activeTab === "scan" ? "stroke-[2.3]" : "stroke-[1.75]"}`} />
            <span className={`text-[11px] whitespace-nowrap ${activeTab === "scan" ? "font-semibold" : "font-medium"}`}>
              اسکن
            </span>
          </a>

          <a
            href="/report"
            aria-current={activeTab === "report" ? "page" : undefined}
            onClick={(e) => {
              e.preventDefault();
              setArchiveMenuOpen(false);
              applyRoutePath("/report", true);
            }}
            className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              activeTab === "report" ? "text-[#0F5C4D]" : "text-[#6B6D67]"
            }`}
          >
            {activeTab === "report" && (
              <span aria-hidden="true" className="absolute top-0 inset-x-5 h-[2.5px] rounded-b-full bg-[#0F5C4D]" />
            )}
            <FileBarChart2 className={`w-5 h-5 ${activeTab === "report" ? "stroke-[2.3]" : "stroke-[1.75]"}`} />
            <span className={`text-[11px] whitespace-nowrap ${activeTab === "report" ? "font-semibold" : "font-medium"}`}>
              نتیجه من
            </span>
          </a>

          <button
            type="button"
            onClick={() => setArchiveMenuOpen(true)}
            className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              isArchiveActive ? "text-[#0F5C4D]" : "text-[#6B6D67]"
            }`}
          >
            {isArchiveActive && (
              <span aria-hidden="true" className="absolute top-0 inset-x-5 h-[2.5px] rounded-b-full bg-[#0F5C4D]" />
            )}
            <BookOpen className={`w-5 h-5 ${isArchiveActive ? "stroke-[2.3]" : "stroke-[1.75]"}`} />
            <span className={`text-[11px] whitespace-nowrap ${isArchiveActive ? "font-semibold" : "font-medium"}`}>
              آرشیو
            </span>
          </button>

          {adminToken && (
            <button
              type="button"
              data-log-ignore="true"
              onClick={() => {
                setArchiveMenuOpen(false);
                setActiveTab("console");
              }}
              className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                activeTab === "console" ? "text-[#0F5C4D]" : "text-[#6B6D67]"
              }`}
            >
              <Terminal className="w-5 h-5 stroke-[1.75]" />
              <span className="text-[11px] font-medium whitespace-nowrap">ادمین</span>
            </button>
          )}
        </div>
      </nav>

      {/* Mobile Archive Bottom Sheet */}
      {archiveMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="آرشیو مدل‌ها"
          className="md:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end"
          onClick={() => setArchiveMenuOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-white border-t border-[#E4E0D8] p-5 pb-safe space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#161715]">آرشیو مدل‌ها و راهنماها</h2>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setArchiveMenuOpen(false)}
                className="w-9 h-9 rounded-xl bg-[#F3F1EC] flex items-center justify-center text-[#2D2F2B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              {archiveLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      setArchiveMenuOpen(false);
                      applyRoutePath(item.href, true);
                    }}
                    className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAF9F6] hover:bg-[#F3F1EC] border border-[#ECE9E2] cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-xl bg-[#EDF4F2] text-[#0F5C4D] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#161715]">{item.label}</div>
                      <div className="text-[11px] text-[#75766F]">{item.desc}</div>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Admin Authentication Gate Modal */}
      <AdminAuthModal
        open={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        onAuthenticated={handleAdminAuthenticated}
      />

      {/* Global Quick 10-second Shape Picker (opened from Report empty state) */}
      <QuickShapeModal
        open={quickPickerOpen}
        initialStyle={userProfile?.gender ?? stylePreference}
        skipStyleStep={Boolean(userProfile)}
        onClose={() => setQuickPickerOpen(false)}
        onComplete={(shapeId, pref) => {
          setQuickPickerOpen(false);
          handleQuickShapeSelect(shapeId, pref);
        }}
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
