import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  Camera,
  Download,
  FileBarChart2,
  Glasses,
  Scissors,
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
import { ShapeAtlas } from "./components/ShapeAtlas";
import { ScanHistory } from "./components/ScanHistory";
import { MobileInstallSheet, OfflineIndicator } from "./components/MobileInstallModal";
import { usePWAInstall } from "./hooks/usePWAInstall";
import {
  clearScanHistory,
  deleteScanRecord,
  loadScanHistory,
  saveScanRecord,
} from "./lib/storage";

type ActiveTab = "scan" | "report" | "glasses" | "beards" | "library";
type LibrarySubTab = "atlas" | "history";

interface ActiveSession {
  id: string;
  imageDataUrl: string;
  thumbnailDataUrl: string;
  imageBase64: string;
  mimeType: "image/jpeg";
  geometric: GeometricAssessment | null;
  aiAnalysis: AiFaceAnalysis | null;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("scan");
  const [librarySubTab, setLibrarySubTab] = useState<LibrarySubTab>("atlas");
  const [stylePreference, setStylePreference] = useState<StylePreference>("male");
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [isAnalyzingAi, setIsAnalyzingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [history, setHistory] = useState<SavedScanRecord[]>([]);
  const [installSheetOpen, setInstallSheetOpen] = useState(false);

  const { isInstalled } = usePWAInstall();

  useEffect(() => {
    setHistory(loadScanHistory());
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  const runServerAiAnalysis = useCallback(
    async (targetSession: ActiveSession, pref: StylePreference) => {
      setIsAnalyzingAi(true);
      setAiError(null);

      try {
        const response = await fetch("/api/analyze-face", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: targetSession.imageBase64,
            mimeType: targetSession.mimeType,
            metrics: targetSession.geometric?.metrics ?? null,
            stylePreference: pref,
          }),
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(
            typeof data?.error === "string"
              ? data.error
              : "خطا در برقراری ارتباط با سرویس تحلیل هوشمند."
          );
        }

        const analysis = data.analysis as AiFaceAnalysis;
        setSession((prev) =>
          prev && prev.id === targetSession.id
            ? { ...prev, aiAnalysis: analysis }
            : prev
        );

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
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "خطا در تحلیل هوشمند چهره. لطفاً مجدداً تلاش کنید.";
        setAiError(msg);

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
      } finally {
        setIsAnalyzingAi(false);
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
      setSession(nextSession);
      setActiveTab("report");
      runServerAiAnalysis(nextSession, stylePreference);
    },
    [runServerAiAnalysis, stylePreference]
  );

  const handleChangeStyleAndReanalyze = (pref: StylePreference) => {
    setStylePreference(pref);
    if (session && session.imageBase64) {
      runServerAiAnalysis(session, pref);
    }
  };

  const handleRetryAi = () => {
    if (session && session.imageBase64) {
      runServerAiAnalysis(session, stylePreference);
    }
  };

  const handleSelectHistoryRecord = (record: SavedScanRecord) => {
    const base64 = record.thumbnailDataUrl.includes(",")
      ? record.thumbnailDataUrl.split(",")[1]
      : "";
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
    setHistory(deleteScanRecord(id));
  };

  const handleClearHistory = () => {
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

  const navItems: { id: ActiveTab; label: string; mobileLabel: string; icon: typeof Camera }[] = [
    { id: "scan", label: "اسکن دوربین", mobileLabel: "دوربین", icon: Camera },
    { id: "report", label: "نتیجه تحلیل", mobileLabel: "نتیجه", icon: FileBarChart2 },
    { id: "glasses", label: "راهنمای عینک", mobileLabel: "عینک", icon: Glasses },
    { id: "beards", label: "مدل‌های ریش", mobileLabel: "ریش", icon: Scissors },
    { id: "library", label: "اطلس و تاریخچه", mobileLabel: "اطلس", icon: BookOpen },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F5] text-[#141513]">
      {/* Desktop Top Bar (Strict 3-zone contract) & Compact Mobile Top Bar */}
      <header className="sticky top-0 z-30 h-[52px] md:h-16 bg-[#F7F7F5]/92 backdrop-blur-md border-b border-[#E5E5E0]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark (single text element) */}
          <button
            type="button"
            onClick={() => setActiveTab("scan")}
            className="text-lg md:text-xl font-extrabold tracking-tight text-[#141513] whitespace-nowrap shrink-0 cursor-pointer"
          >
            رخ‌سنج
          </button>

          {/* Zone 2: 5 clean single-line text nav links (Desktop) */}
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
            stylePreference={stylePreference}
            onChangeStyleAndReanalyze={handleChangeStyleAndReanalyze}
            onRetryAi={handleRetryAi}
            onStartNewScan={() => setActiveTab("scan")}
            onOpenBeardAdvisor={() => setActiveTab("beards")}
            onOpenGlassesAdvisor={() => setActiveTab("glasses")}
          />
        )}

        {activeTab === "glasses" && (
          <GlassesAdvisor
            detectedShape={latestShape}
            aiGlassesGuide={latestAiGlassesGuide}
            onStartScan={() => setActiveTab("scan")}
          />
        )}

        {activeTab === "beards" && (
          <BeardAdvisor
            detectedShape={latestShape}
            aiBeardGuide={latestAiBeardGuide}
            onStartScan={() => setActiveTab("scan")}
          />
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
                  onClick={() => setLibrarySubTab("atlas")}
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
                  onClick={() => setLibrarySubTab("history")}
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
      </main>

      {/* Mobile Fixed Thumb-Zone Bottom Tab Bar (Compact 56px, combined sticky <= 15%) */}
      <nav
        aria-label="ناوبری موبایل"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E5E5E0] pb-safe"
      >
        <div className="grid grid-cols-5 h-14">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => setActiveTab(item.id)}
                className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active ? "text-[#0F5C4D]" : "text-[#6B6D67]"
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-4 h-[2.5px] rounded-b-full bg-[#0F5C4D]"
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

      {/* Mobile PWA Install Sheet & Offline Connectivity Indicator */}
      <MobileInstallSheet
        open={installSheetOpen}
        onClose={() => setInstallSheetOpen(false)}
      />
      <OfflineIndicator />
    </div>
  );
}
