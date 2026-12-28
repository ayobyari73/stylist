import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Check,
  Copy,
  Download,
  ImagePlus,
  LogOut,
  MessageSquareHeart,
  MousePointerClick,
  Navigation,
  Pause,
  Phone,
  Play,
  RefreshCw,
  ScrollText,
  Search,
  Send,
  Smartphone,
  Star,
  Terminal,
  Trash2,
} from "lucide-react";
import {
  BehaviorCategory,
  BehaviorLogEntry,
  clearLocalBehaviorLogs,
  isBehaviorRecording,
  setBehaviorRecording,
  summarizeSections,
} from "../lib/behaviorLogger";
import { FACE_SHAPES, formatFaNumber } from "../data/faceShapes";
import { FaceShapeId } from "../types/face";
import { MediaManagerPanel } from "./MediaManagerPanel";

interface SavedLeadRecord {
  id: string;
  createdAt: string;
  phone: string;
  name: string;
  age: number | null;
  gender: "male" | "female" | "child";
  faceShape: string;
  confidence: number;
  source: string;
}

interface SavedFeedbackRecord {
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

interface TelegramStatusState {
  configured: boolean;
  channelId: string | null;
}

interface BehaviorConsoleProps {
  adminToken: string;
  knownSections: string[];
  onLogout: () => void;
  onSessionExpired: () => void;
}

const CATEGORY_META: Record<
  BehaviorCategory,
  { labelFa: string; code: string; colorClass: string }
> = {
  navigation: {
    labelFa: "ناوبری و بازدید",
    code: "NAV",
    colorClass: "text-[#38BDF8]",
  },
  scroll: {
    labelFa: "اسکرول صفحه",
    code: "SCR",
    colorClass: "text-[#FBBF24]",
  },
  interaction: {
    labelFa: "تعامل و کلیک",
    code: "CLK",
    colorClass: "text-[#34D399]",
  },
  camera: {
    labelFa: "دوربین و تحلیل",
    code: "CAM",
    colorClass: "text-[#C084FC]",
  },
  history: {
    labelFa: "تاریخچه",
    code: "HIS",
    colorClass: "text-[#FB7185]",
  },
  pwa: {
    labelFa: "نصب نسخه موبایل",
    code: "PWA",
    colorClass: "text-[#2DD4BF]",
  },
};

interface AiDiagnosticEvent {
  timestamp: string;
  model: string;
  ok: boolean;
  status: number;
  code: string;
  elapsedMs: number;
  message: string;
}

interface AiStatusState {
  configured: boolean;
  customBaseUrl: boolean;
  primaryModel: string;
  fallbackModels: string[];
  recentEvents: AiDiagnosticEvent[];
}

export function BehaviorConsole({
  adminToken,
  knownSections,
  onLogout,
  onSessionExpired,
}: BehaviorConsoleProps) {
  const [consoleTab, setConsoleTab] = useState<"logs" | "leads" | "media">("logs");
  const [logs, setLogs] = useState<BehaviorLogEntry[]>([]);
  const [leads, setLeads] = useState<SavedLeadRecord[]>([]);
  const [feedback, setFeedback] = useState<SavedFeedbackRecord[]>([]);
  const [leadCount, setLeadCount] = useState<number>(0);
  const [feedbackCount, setFeedbackCount] = useState<number>(0);
  const [mobileInstallCount, setMobileInstallCount] = useState<number>(0);
  const [aiStatus, setAiStatus] = useState<AiStatusState | null>(null);
  const [telegramStatus, setTelegramStatus] = useState<TelegramStatusState | null>(null);
  const [resendingFeedbackId, setResendingFeedbackId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [recording, setRecording] = useState<boolean>(() => isBehaviorRecording());
  const [categoryFilter, setCategoryFilter] = useState<"all" | BehaviorCategory>("all");
  const [sectionFilter, setSectionFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const fetchServerLogs = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/logs", {
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });
      if (response.status === 401) {
        onSessionExpired();
        return;
      }
      if (!response.ok) return;
      const data = await response.json();
      if (Array.isArray(data?.logs)) {
        setLogs(data.logs);
      }
      if (typeof data?.mobileInstallCount === "number") {
        setMobileInstallCount(data.mobileInstallCount);
      }
      if (typeof data?.leadCount === "number") {
        setLeadCount(data.leadCount);
      }
      if (typeof data?.feedbackCount === "number") {
        setFeedbackCount(data.feedbackCount);
      }
      if (data?.aiStatus && typeof data.aiStatus === "object") {
        setAiStatus(data.aiStatus as AiStatusState);
      }
      if (data?.telegramStatus && typeof data.telegramStatus === "object") {
        setTelegramStatus(data.telegramStatus as TelegramStatusState);
      }
    } catch {
      // Keep last loaded state on transient network drop
    } finally {
      setLoading(false);
    }
  }, [adminToken, onSessionExpired]);

  const fetchServerLeads = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/leads", {
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });
      if (response.status === 401) {
        onSessionExpired();
        return;
      }
      if (!response.ok) return;
      const data = await response.json();
      if (Array.isArray(data?.leads)) {
        setLeads(data.leads);
        setLeadCount(data.leads.length);
      }
      if (Array.isArray(data?.feedback)) {
        setFeedback(data.feedback);
        setFeedbackCount(data.feedback.length);
      }
      if (data?.telegramStatus && typeof data.telegramStatus === "object") {
        setTelegramStatus(data.telegramStatus as TelegramStatusState);
      }
    } catch {
      // Keep last loaded state
    }
  }, [adminToken, onSessionExpired]);

  const handleDeleteLead = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/leads/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      if (res.ok) {
        setLeads((prev) => {
          const next = prev.filter((item) => item.id !== id);
          setLeadCount(next.length);
          return next;
        });
      }
    } catch {
      // Ignore network errors
    }
  };

  const handleDeleteFeedback = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/feedback/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      if (res.ok) {
        setFeedback((prev) => {
          const next = prev.filter((item) => item.id !== id);
          setFeedbackCount(next.length);
          return next;
        });
      }
    } catch {
      // Ignore network errors
    }
  };

  const handleResendFeedback = async (id: string) => {
    setResendingFeedbackId(id);
    try {
      const res = await fetch(`/api/admin/feedback/${encodeURIComponent(id)}/resend`, {
        method: "POST",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await res.json().catch(() => null);
      if (data?.item) {
        setFeedback((prev) =>
          prev.map((entry) => (entry.id === id ? (data.item as SavedFeedbackRecord) : entry))
        );
      }
    } catch {
      // Ignore network errors
    } finally {
      setResendingFeedbackId(null);
    }
  };

  const handleDownloadLeadsCsv = () => {
    const headers = ["createdAt", "name", "phone", "age", "gender", "faceShape", "confidence", "source"];
    const rows = leads.map((l) =>
      headers
        .map((k) => {
          const val = String((l as unknown as Record<string, unknown>)[k] ?? "").replace(/"/g, '""');
          return `"${val}"`;
        })
        .join(",")
    );
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rokhsanj-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    fetchServerLogs();
    fetchServerLeads();
    const timer = window.setInterval(() => {
      fetchServerLogs();
      if (consoleTab === "leads") fetchServerLeads();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [fetchServerLogs, fetchServerLeads, consoleTab]);

  const sectionSummaries = useMemo(
    () => summarizeSections(logs, knownSections),
    [logs, knownSections]
  );

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((entry) => {
      if (categoryFilter !== "all" && entry.category !== categoryFilter) return false;
      if (sectionFilter !== "all" && entry.section !== sectionFilter) return false;
      if (!q) return true;
      return (
        entry.action.toLowerCase().includes(q) ||
        entry.details.toLowerCase().includes(q) ||
        entry.section.toLowerCase().includes(q) ||
        entry.clientSessionId.toLowerCase().includes(q)
      );
    });
  }, [logs, categoryFilter, sectionFilter, searchQuery]);

  const countsByCategory = useMemo(() => {
    const counts: Record<BehaviorCategory, number> = {
      navigation: 0,
      scroll: 0,
      interaction: 0,
      camera: 0,
      history: 0,
      pwa: 0,
    };
    for (const log of logs) {
      counts[log.category] += 1;
    }
    return counts;
  }, [logs]);

  const handleToggleRecording = () => {
    const next = !recording;
    setBehaviorRecording(next);
    setRecording(next);
  };

  const handleClearAll = async () => {
    try {
      const response = await fetch("/api/admin/logs", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });
      if (response.status === 401) {
        onSessionExpired();
        return;
      }
      clearLocalBehaviorLogs();
      setLogs([]);
      setMobileInstallCount(0);
      setConfirmClear(false);
    } catch {
      // Ignore network errors
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(filteredLogs, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(filteredLogs, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rokhsanj-admin-logs-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6" data-console-root="true">
      {/* Header & Admin Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#0F5C4D] mb-1">
            دسترسی اختصاصی مدیریت
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#141513] tracking-tight">
            کنسول لاگ رفتار کاربران
          </h1>
          <p className="text-sm text-[#575854] mt-1.5">
            پایش لحظه‌ای بازدید بخش‌ها، اسکرول صفحه، کلیک‌ها و تعامل‌های دوربین کاربران
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-log-ignore="true"
            onClick={fetchServerLogs}
            className="min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-xl bg-white border border-[#E5E5E0] hover:bg-[#F7F7F5] text-[#141513] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>به‌روزرسانی</span>
          </button>

          <button
            type="button"
            data-log-ignore="true"
            onClick={handleToggleRecording}
            className={`min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              recording
                ? "bg-[#0F5C4D] hover:bg-[#13725F] text-white"
                : "bg-[#F2F2EE] hover:bg-[#E7E7E1] text-[#141513]"
            }`}
          >
            {recording ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>ثبت فعال</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>ثبت متوقف</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-log-ignore="true"
            onClick={handleCopyJson}
            disabled={filteredLogs.length === 0}
            className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-[#E5E5E0] hover:bg-[#F7F7F5] text-[#141513] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45"
          >
            {copiedJson ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#0F5C4D]" />
                <span>کپی شد</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>کپی JSON</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-log-ignore="true"
            onClick={handleDownloadJson}
            disabled={filteredLogs.length === 0}
            className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-[#E5E5E0] hover:bg-[#F7F7F5] text-[#141513] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45"
          >
            <Download className="w-3.5 h-3.5" />
            <span>خروجی</span>
          </button>

          {!confirmClear ? (
            <button
              type="button"
              data-log-ignore="true"
              onClick={() => setConfirmClear(true)}
              disabled={logs.length === 0}
              className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-[#E5E5E0] hover:bg-[#FEF2F2] hover:border-[#FECACA] text-[#991B1B] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>پاک‌سازی</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-log-ignore="true"
                onClick={handleClearAll}
                className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-xl bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                تأیید حذف ({formatFaNumber(logs.length)})
              </button>
              <button
                type="button"
                data-log-ignore="true"
                onClick={() => setConfirmClear(false)}
                className="min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-xl bg-[#F2F2EE] text-[#2D2F2B] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                انصراف
              </button>
            </div>
          )}

          <button
            type="button"
            data-log-ignore="true"
            onClick={onLogout}
            className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-xl bg-[#141513] hover:bg-[#2D2F2B] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>خروج ادمین</span>
          </button>
        </div>
      </div>

      {/* Console Tab Switcher: Behavior Logs vs Saved Leads & Feedback vs Media */}
      <div className="inline-flex max-w-full overflow-x-auto p-1 rounded-xl bg-[#EAE6DE] gap-1 no-scrollbar">
        <button
          type="button"
          data-log-ignore="true"
          onClick={() => setConsoleTab("logs")}
          className={`min-h-[40px] px-4 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
            consoleTab === "logs"
              ? "bg-white text-[#141513] shadow-xs"
              : "text-[#575854] hover:text-[#141513]"
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>لاگ رفتار کاربران ({formatFaNumber(logs.length)})</span>
        </button>
        <button
          type="button"
          data-log-ignore="true"
          onClick={() => {
            setConsoleTab("leads");
            fetchServerLeads();
          }}
          className={`min-h-[40px] px-4 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            consoleTab === "leads"
              ? "bg-white text-[#141513] shadow-xs"
              : "text-[#575854] hover:text-[#141513]"
          }`}
        >
          <Phone className="w-3.5 h-3.5" />
          <span>شماره‌ها و فیدبک‌ها ({formatFaNumber(leadCount)} / {formatFaNumber(feedbackCount)})</span>
        </button>
        <button
          type="button"
          data-log-ignore="true"
          onClick={() => setConsoleTab("media")}
          className={`min-h-[40px] px-4 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            consoleTab === "media"
              ? "bg-white text-[#141513] shadow-xs"
              : "text-[#575854] hover:text-[#141513]"
          }`}
        >
          <ImagePlus className="w-3.5 h-3.5" />
          <span>مدیریت عکس‌ها</span>
        </button>
      </div>

      {consoleTab === "media" && (
        <MediaManagerPanel adminToken={adminToken} onSessionExpired={onSessionExpired} />
      )}

      {consoleTab === "leads" && (
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-[#E5E5E0] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#141513] inline-flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#0F5C4D]" />
                  <span>شماره تلفن‌های ذخیره‌شده ({formatFaNumber(leads.length)})</span>
                </h2>
                <p className="text-xs text-[#6B6D67] mt-0.5">
                  کاربرانی که نتیجه اسکن اختصاصی خود را با شماره تلفن ثبت کرده‌اند
                </p>
              </div>
              <button
                type="button"
                data-log-ignore="true"
                disabled={leads.length === 0}
                onClick={handleDownloadLeadsCsv}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <Download className="w-3.5 h-3.5" />
                <span>دانلود CSV</span>
              </button>
            </div>

            {leads.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#6B6D67]">
                هنوز شماره تلفنی ثبت نشده است.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-[#EFEFEA] text-[#6B6D67]">
                      <th className="py-2.5 px-2 font-semibold">نام</th>
                      <th className="py-2.5 px-2 font-semibold">شماره تماس</th>
                      <th className="py-2.5 px-2 font-semibold">سن / گروه</th>
                      <th className="py-2.5 px-2 font-semibold">فرم صورت</th>
                      <th className="py-2.5 px-2 font-semibold">منبع</th>
                      <th className="py-2.5 px-2 font-semibold">زمان</th>
                      <th className="py-2.5 px-2 font-semibold" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F1EC]">
                    {leads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-[#FAF9F6]">
                        <td className="py-2.5 px-2 font-bold text-[#141513]">{lead.name || "—"}</td>
                        <td className="py-2.5 px-2 font-mono tabular-nums text-[#0F5C4D] font-bold" dir="ltr">
                          {lead.phone}
                        </td>
                        <td className="py-2.5 px-2 text-[#4A4C47]">
                          {lead.gender === "child"
                            ? "کودک"
                            : lead.gender === "female"
                              ? "خانم"
                              : "آقا"}
                          {lead.age ? ` · ${formatFaNumber(lead.age)}` : ""}
                        </td>
                        <td className="py-2.5 px-2 font-semibold text-[#141513]">
                          {FACE_SHAPES[lead.faceShape as FaceShapeId]?.nameFa ?? lead.faceShape}
                        </td>
                        <td className="py-2.5 px-2 text-[#6B6D67]">
                          {lead.source === "quick_shape" ? "انتخاب سریع" : "اسکن"}
                        </td>
                        <td className="py-2.5 px-2 text-[#6B6D67] tabular-nums" dir="ltr">
                          {new Date(lead.createdAt).toLocaleString("fa-IR")}
                        </td>
                        <td className="py-2.5 px-2 text-left">
                          <button
                            type="button"
                            data-log-ignore="true"
                            onClick={() => handleDeleteLead(lead.id)}
                            aria-label="حذف شماره"
                            className="p-1.5 rounded-lg text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-[#E5E5E0] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#141513] inline-flex items-center gap-2">
                <MessageSquareHeart className="w-4 h-4 text-[#A87F43]" />
                <span>بازخوردهای کاربران ({formatFaNumber(feedback.length)})</span>
              </h2>
              {telegramStatus && (
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${
                    telegramStatus.configured
                      ? "bg-[#EDF4F2] text-[#0F5C4D] border border-[#CBE0D9]"
                      : "bg-[#FEF6E7] text-[#8B632B] border border-[#EFE0BE]"
                  }`}
                >
                  <Send className="w-3 h-3" />
                  {telegramStatus.configured ? (
                    <span dir="ltr">Telegram Auto-Post: {telegramStatus.channelId}</span>
                  ) : (
                    <span>ارسال خودکار به کانال تلگرام غیرفعال (نیاز به تنظیم TELEGRAM_BOT_TOKEN و TELEGRAM_CHANNEL_ID)</span>
                  )}
                </span>
              )}
            </div>
            {feedback.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#6B6D67]">
                هنوز بازخوردی ثبت نشده است.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {feedback.map((item) => (
                  <article key={item.id} className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#ECE9E2] space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#141513]">
                        {item.name || "کاربر"}
                        {item.phone ? ` · ${item.phone}` : ""}
                      </span>
                      <div className="flex items-center gap-2">
                        {item.rating !== null && (
                          <span className="inline-flex items-center gap-0.5 text-[#A87F43]">
                            <Star className="w-3.5 h-3.5 fill-[#A87F43]" />
                            <span className="font-bold tabular-nums">{formatFaNumber(item.rating)}/۵</span>
                          </span>
                        )}
                        {telegramStatus?.configured && item.telegramStatus !== "sent" && (
                          <button
                            type="button"
                            data-log-ignore="true"
                            disabled={resendingFeedbackId === item.id}
                            onClick={() => handleResendFeedback(item.id)}
                            title="ارسال مجدد به کانال تلگرام"
                            aria-label="ارسال مجدد به تلگرام"
                            className="p-1.5 rounded-lg text-[#0F5C4D] hover:bg-[#EDF4F2] disabled:opacity-50 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          data-log-ignore="true"
                          onClick={() => handleDeleteFeedback(item.id)}
                          title="حذف بازخورد"
                          aria-label="حذف بازخورد"
                          className="p-1.5 rounded-lg text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-[#2D2F2B] leading-relaxed whitespace-pre-line">{item.message}</p>
                    <div className="text-[11px] text-[#6B6D67] flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#ECE9E2]">
                      <span>{FACE_SHAPES[item.faceShape as FaceShapeId]?.nameFa ?? item.faceShape}</span>
                      <span
                        className={`font-semibold ${
                          item.telegramStatus === "sent"
                            ? "text-[#0F5C4D]"
                            : item.telegramStatus === "failed"
                              ? "text-[#991B1B]"
                              : "text-[#8B632B]"
                        }`}
                        title={item.telegramError || undefined}
                      >
                        {item.telegramStatus === "sent"
                          ? "ارسال‌شده به تلگرام"
                          : item.telegramStatus === "failed"
                            ? "خطا در ارسال تلگرام"
                            : "ثبت‌شده در پنل مدیریت"}
                      </span>
                      <span>{new Date(item.createdAt).toLocaleString("fa-IR")}</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {consoleTab === "logs" && (
      <div className="space-y-6">

      {/* Admin-only AI Connectivity Diagnostics */}
      {aiStatus && (
        <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-[#141513] font-semibold">
              <span>وضعیت اتصال هوش مصنوعی سرور</span>
              <span aria-hidden="true" className="text-[#9A9C95]">·</span>
              <span className={aiStatus.configured ? "text-[#0F5C4D]" : "text-[#B91C1C]"}>
                {aiStatus.configured ? "کلید GEMINI_API_KEY تنظیم شده" : "کلید GEMINI_API_KEY تنظیم نشده"}
              </span>
              <span aria-hidden="true" className="text-[#9A9C95]">·</span>
              <span className="font-normal text-[#575854]">
                پروکسی سفارشی: {aiStatus.customBaseUrl ? "فعال" : "خاموش"}
              </span>
            </div>
            <span className="font-mono text-[11px] text-[#6B6D67]" dir="ltr">
              {aiStatus.primaryModel}
            </span>
          </div>

          {aiStatus.recentEvents.length > 0 ? (
            <div className="divide-y divide-[#EFEFEA] border-t border-[#EFEFEA] pt-1">
              {aiStatus.recentEvents.slice(0, 5).map((ev, idx) => (
                <div
                  key={`${ev.timestamp}-${idx}`}
                  className="py-1.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px]"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`font-mono font-semibold ${
                        ev.ok ? "text-[#0F5C4D]" : "text-[#B91C1C]"
                      }`}
                      dir="ltr"
                    >
                      {ev.code} ({ev.status})
                    </span>
                    <span className="font-mono text-[#4A4C47]" dir="ltr">
                      {ev.model}
                    </span>
                    <span className="text-[#6B6D67] tabular-nums">
                      {formatFaNumber(ev.elapsedMs)} ms
                    </span>
                  </div>
                  <div className="text-[#575854] truncate max-w-full sm:max-w-[52%]" dir="ltr">
                    {ev.message}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#6B6D67] border-t border-[#EFEFEA] pt-2">
              هنوز درخواستی به سرویس تحلیل هوشمند در این اجرای سرور ثبت نشده است.
            </p>
          )}
        </div>
      )}

      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4">
          <div className="flex items-center justify-between text-xs text-[#6B6D67] mb-1.5">
            <span>کل رویدادهای ثبت‌شده</span>
            <Activity className="w-4 h-4 text-[#0F5C4D]" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#141513]">
            {formatFaNumber(logs.length)}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4">
          <div className="flex items-center justify-between text-xs text-[#6B6D67] mb-1.5">
            <span>تغییر بخش‌ها (بازدید)</span>
            <Navigation className="w-4 h-4 text-[#0F5C4D]" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#141513]">
            {formatFaNumber(countsByCategory.navigation)}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4">
          <div className="flex items-center justify-between text-xs text-[#6B6D67] mb-1.5">
            <span>رویدادهای اسکرول</span>
            <ScrollText className="w-4 h-4 text-[#0F5C4D]" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#141513]">
            {formatFaNumber(countsByCategory.scroll)}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4">
          <div className="flex items-center justify-between text-xs text-[#6B6D67] mb-1.5">
            <span>کلیک و تعاملات</span>
            <MousePointerClick className="w-4 h-4 text-[#0F5C4D]" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#141513]">
            {formatFaNumber(
              countsByCategory.interaction + countsByCategory.camera + countsByCategory.history
            )}
          </div>
        </div>

        <div className="col-span-2 sm:col-span-1 bg-[#F4F8F6] rounded-2xl border border-[#D4E6E0] p-4">
          <div className="flex items-center justify-between text-xs text-[#0F5C4D] font-semibold mb-1.5">
            <span>نصب نسخه موبایل</span>
            <Smartphone className="w-4 h-4 text-[#0F5C4D]" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-bold font-mono tabular-nums text-[#141513]">
              {formatFaNumber(mobileInstallCount)}
            </span>
            <span className="text-xs text-[#575854]">نفر (دستگاه یکتا)</span>
          </div>
        </div>
      </div>

      {/* Per-Section Engagement & Max Scroll Depth Breakdown */}
      <section className="bg-white rounded-3xl border border-[#E5E5E0] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-bold text-[#141513]">
            آمار بازدید و عمق اسکرول به تفکیک بخش‌ها
          </h2>
          <span className="text-xs text-[#6B6D67]">
            برای فیلتر کردن لاگ‌ها روی هر بخش کلیک کنید
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sectionSummaries.map((item) => {
            const isSelected = sectionFilter === item.section;
            return (
              <button
                key={item.section}
                type="button"
                data-log-ignore="true"
                onClick={() =>
                  setSectionFilter((prev) => (prev === item.section ? "all" : item.section))
                }
                className={`text-right p-4 rounded-2xl border transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[#F4F8F6] border-[#0F5C4D]"
                    : "bg-[#F7F7F5] border-transparent hover:border-[#D6D6D0]"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-sm font-bold text-[#141513]">{item.section}</span>
                  <span className="text-xs font-mono tabular-nums font-semibold text-[#0F5C4D]">
                    {formatFaNumber(item.visits)} بازدید
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-[#575854] mb-1.5">
                  <span>تعامل: {formatFaNumber(item.interactions)}</span>
                  <span className="font-mono tabular-nums">
                    اسکرول تا {formatFaNumber(item.maxScrollPercent)}٪
                  </span>
                </div>

                <div className="h-1.5 w-full rounded-full bg-[#E5E5E0] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0F5C4D] transition-all duration-300"
                    style={{ width: `${Math.max(item.visits > 0 ? 4 : 0, item.maxScrollPercent)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filter Toolbar & Live Console Viewport */}
      <section className="bg-white rounded-3xl border border-[#E5E5E0] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            role="radiogroup"
            aria-label="فیلتر نوع رویداد"
            className="flex flex-wrap gap-1.5"
          >
            {(
              [
                { id: "all", label: "همه رویدادها" },
                { id: "navigation", label: "بازدید بخش" },
                { id: "scroll", label: "اسکرول" },
                { id: "interaction", label: "کلیک و فیلتر" },
                { id: "camera", label: "دوربین و تحلیل" },
                { id: "history", label: "تاریخچه" },
                { id: "pwa", label: "نصب موبایل" },
              ] as const
            ).map((opt) => {
              const active = categoryFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-log-ignore="true"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setCategoryFilter(opt.id)}
                  className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-[#141513] text-white"
                      : "bg-[#F2F2EE] text-[#2D2F2B] hover:bg-[#E7E7E1]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <select
              aria-label="فیلتر بر اساس بخش"
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              className="min-h-[40px] px-3 rounded-xl border border-[#E5E5E0] bg-[#F7F7F5] text-xs font-medium text-[#141513]"
            >
              <option value="all">همه بخش‌ها</option>
              {knownSections.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>

            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-[#6B6D67] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجو در لاگ‌ها..."
                className="w-full min-h-[40px] pr-8 pl-3 rounded-xl border border-[#E5E5E0] bg-[#F7F7F5] text-xs text-[#141513] placeholder:text-[#8E9189]"
              />
            </div>
          </div>
        </div>

        {/* High-Contrast Dark Console Stream */}
        <div className="rounded-2xl bg-[#111210] border border-[#252723] overflow-hidden">
          <div className="px-4 py-2.5 bg-[#181A17] border-b border-[#252723] flex items-center justify-between gap-3 text-xs text-[#B8BAB3]">
            <div className="flex items-center gap-2 font-mono">
              <Terminal className="w-3.5 h-3.5 text-[#34D399]" />
              <span>ADMIN USER BEHAVIOR STREAM</span>
            </div>
            <span className="font-mono tabular-nums text-[11px] text-[#8E9189]">
              {formatFaNumber(filteredLogs.length)} / {formatFaNumber(logs.length)}
            </span>
          </div>

          {loading ? (
            <div className="py-12 px-4 text-center text-xs text-[#8E9189]">
              در حال دریافت لاگ‌های سرور...
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="py-12 px-4 text-center text-xs text-[#8E9189]">
              هیچ رویدادی مطابق فیلتر فعلی ثبت نشده است.
            </div>
          ) : (
            <div
              data-console-scroll="true"
              className="max-h-[500px] overflow-y-auto divide-y divide-[#1E201D]"
            >
              {filteredLogs.map((entry) => {
                const meta = CATEGORY_META[entry.category];
                const isExpanded = expandedLogId === entry.id;
                return (
                  <div
                    key={entry.id}
                    className="px-3.5 sm:px-4 py-2.5 hover:bg-[#191B18] transition-colors text-xs"
                  >
                    <button
                      type="button"
                      data-log-ignore="true"
                      onClick={() =>
                        setExpandedLogId((prev) => (prev === entry.id ? null : entry.id))
                      }
                      className="w-full text-right flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
                        <span
                          dir="ltr"
                          className="font-mono tabular-nums text-[11px] text-[#8E9189] shrink-0"
                        >
                          {entry.timeFormatted}
                        </span>
                        <span
                          dir="ltr"
                          className={`font-mono text-[11px] font-bold shrink-0 ${meta.colorClass}`}
                        >
                          [{meta.code}]
                        </span>
                        <span
                          dir="ltr"
                          className="font-mono text-[11px] text-[#6EE7B7] shrink-0"
                        >
                          {entry.clientSessionId}
                        </span>
                        <span className="text-[#D4D6CE] font-semibold shrink-0">
                          {entry.section}
                        </span>
                        <span className="text-white font-medium">{entry.action}</span>
                        {entry.details && (
                          <span className="text-[#9CA096] truncate max-w-full sm:max-w-md">
                            — {entry.details}
                          </span>
                        )}
                      </div>

                      <div
                        dir="ltr"
                        className="flex items-center gap-3 font-mono tabular-nums text-[11px] text-[#8E9189] shrink-0 self-end sm:self-auto"
                      >
                        <span>scroll:{entry.scrollPercent}%</span>
                        <span>y:{entry.scrollY}px</span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div
                        dir="ltr"
                        className="mt-2 p-2.5 rounded-xl bg-[#0A0B09] border border-[#252723] text-[11px] font-mono text-[#B8BAB3] overflow-x-auto text-left"
                      >
                        {JSON.stringify(entry, null, 2)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
      </div>
      )}
    </div>
  );
}
