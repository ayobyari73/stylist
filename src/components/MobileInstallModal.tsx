import { useEffect, useState } from "react";
import { Check, Copy, Download, Share, Smartphone, WifiOff, X } from "lucide-react";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
import { usePWAInstall } from "../hooks/usePWAInstall";

interface MobileInstallSheetProps {
  open: boolean;
  onClose: () => void;
}

export function MobileInstallSheet({ open, onClose }: MobileInstallSheetProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [installing, setInstalling] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleNativeInstall = async () => {
    setInstalling(true);
    try {
      const ok = await install();
      if (ok) onClose();
    } finally {
      setInstalling(false);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-mobile-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl border border-[#E5E5E0] p-5 sm:p-6 pb-safe shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle on mobile */}
        <div className="sm:hidden w-10 h-1.5 bg-[#D5D6D0] rounded-full mx-auto mb-4" />

        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="آیکون اپلیکیشن رخ‌سنج"
              className="w-12 h-12 rounded-2xl border border-[#E5E5E0] shrink-0"
            />
            <div>
              <h2 id="install-mobile-title" className="text-base font-bold text-[#141513]">
                نصب نسخه موبایل رخ‌سنج
              </h2>
              <p className="text-xs text-[#575854] mt-0.5">
                اجرای تمام‌صفحه روی گوشی بدون نوار مرورگر · دسترسی سریع به دوربین و راهنماها
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره نصب"
            className="min-h-[44px] min-w-[44px] rounded-xl text-[#575854] hover:bg-[#F2F2EE] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isInstalled ? (
          <div className="p-4 rounded-2xl bg-[#F4F8F6] border border-[#D4E6E0] text-sm text-[#0F5C4D] flex items-center gap-2.5">
            <Check className="w-5 h-5 shrink-0" />
            <span>نسخه موبایل رخ‌سنج هم‌اکنون روی این دستگاه نصب و فعال است.</span>
          </div>
        ) : (
          <div className="space-y-4">
            {isInstallable && (
              <button
                type="button"
                onClick={handleNativeInstall}
                disabled={installing}
                className="w-full min-h-[48px] rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{installing ? "در حال نصب..." : "نصب مستقیم روی گوشی"}</span>
              </button>
            )}

            {/* iOS Safari instructions */}
            <div
              className={`p-4 rounded-2xl border ${
                isIOS ? "bg-[#F4F8F6] border-[#D4E6E0]" : "bg-[#F7F7F5] border-[#EFEFEA]"
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-bold text-[#141513] mb-2">
                <Share className="w-4 h-4 text-[#0F5C4D]" />
                <span>نصب روی آیفون (iOS Safari)</span>
              </div>
              <ol className="space-y-1.5 text-xs text-[#3F413C] leading-relaxed">
                <li>۱. در نوار پایین مرورگر سافاری روی دکمه اشتراک‌گذاری (Share) بزنید.</li>
                <li>۲. صفحه را به پایین بکشید و گزینه «Add to Home Screen» را انتخاب کنید.</li>
                <li>۳. روی «Add» بزنید تا آیکون رخ‌سنج مانند یک اپلیکیشن به صفحه اصلی اضافه شود.</li>
              </ol>
            </div>

            {/* Android Chrome instructions */}
            {!isInstallable && (
              <div className="p-4 rounded-2xl bg-[#F7F7F5] border border-[#EFEFEA]">
                <div className="flex items-center gap-2 text-sm font-bold text-[#141513] mb-2">
                  <Smartphone className="w-4 h-4 text-[#0F5C4D]" />
                  <span>نصب روی اندروید (Chrome)</span>
                </div>
                <ol className="space-y-1.5 text-xs text-[#3F413C] leading-relaxed">
                  <li>۱. برنامه را در مرورگر کروم گوشی باز کنید و روی منوی سه‌نقطه بالا بزنید.</li>
                  <li>۲. گزینه «Install app» یا «افزودن به صفحه اصلی» را انتخاب کنید.</li>
                  <li>۳. با تأیید نصب، برنامه به‌صورت تمام‌صفحه و آماده استفاده آفلاین نصب می‌شود.</li>
                </ol>
              </div>
            )}

            {/* Copy link to open directly on phone */}
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#EFEFEA]">
              <span className="text-xs text-[#575854]">
                اگر با کامپیوتر هستید، لینک را در گوشی باز کنید:
              </span>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F2F2EE] hover:bg-[#E7E7E1] text-xs font-semibold text-[#141513] inline-flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#0F5C4D]" />
                    <span>لینک کپی شد</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>کپی لینک</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-16 md:bottom-4 left-4 right-4 md:right-auto z-50 flex items-center gap-2 rounded-xl bg-[#92400E] px-3.5 py-2.5 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>حالت آفلاین — راهنمای عینک، مدل ریش، اطلس فرم‌ها و تاریخچه در دسترس هستند.</span>
    </div>
  );
}
