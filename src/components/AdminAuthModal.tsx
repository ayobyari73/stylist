import React, { useEffect, useState } from "react";
import { AlertCircle, KeyRound, Loader2, Lock, ShieldCheck, X } from "lucide-react";

interface AdminAuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (token: string) => void;
}

export function AdminAuthModal({
  open,
  onClose,
  onAuthenticated,
}: AdminAuthModalProps) {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [passcode, setPasscode] = useState("");
  const [confirmPasscode, setConfirmPasscode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    setError(null);
    setPasscode("");
    setConfirmPasscode("");
    setLoadingStatus(true);

    let cancelled = false;
    fetch("/api/admin/status")
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setConfigured(Boolean(data?.configured));
      })
      .catch(() => {
        if (cancelled) return;
        setError("خطا در بررسی وضعیت پنل ادمین.");
      })
      .finally(() => {
        if (!cancelled) setLoadingStatus(false);
      });

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      cancelled = true;
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!configured) {
      if (passcode.trim().length < 6) {
        setError("رمز عبور ادمین باید حداقل ۶ کاراکتر باشد.");
        return;
      }
      if (passcode.trim() !== confirmPasscode.trim()) {
        setError("رمز عبور و تکرار آن یکسان نیستند.");
        return;
      }
    } else if (!passcode.trim()) {
      setError("لطفاً رمز عبور ادمین را وارد کنید.");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = configured ? "/api/admin/login" : "/api/admin/setup";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data?.token !== "string") {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "احراز هویت ناموفق بود."
        );
      }

      onAuthenticated(data.token);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "خطا در ورود ادمین.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-auth-title"
      data-log-ignore="true"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl border border-[#E5E5E0] p-6 sm:p-7 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#0F5C4D]/10 text-[#0F5C4D] flex items-center justify-center shrink-0">
              {configured ? <Lock className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
            </div>
            <div>
              <h2 id="admin-auth-title" className="text-lg font-bold text-[#141513]">
                {configured ? "ورود به کنسول ادمین" : "تنظیم رمز اولیه ادمین"}
              </h2>
              <p className="text-xs text-[#575854] mt-0.5">
                {configured
                  ? "مشاهده لاگ‌های رفتار کاربران فقط با رمز عبور ادمین مجاز است"
                  : "یک رمز عبور برای محافظت از کنسول لاگ ادمین انتخاب کنید"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-[#F2F2EE] text-[#575854] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {loadingStatus ? (
          <div className="py-8 flex flex-col items-center justify-center gap-2 text-xs text-[#575854]">
            <Loader2 className="w-5 h-5 animate-spin text-[#0F5C4D]" />
            <span>در حال بررسی وضعیت امنیتی سرور...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-passcode-input"
                className="block text-xs font-semibold text-[#141513]"
              >
                {configured ? "رمز عبور ادمین" : "رمز عبور جدید ادمین (حداقل ۶ کاراکتر)"}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#6B6D67] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-passcode-input"
                  type="password"
                  autoFocus
                  autoComplete={configured ? "current-password" : "new-password"}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[46px] pr-10 pl-3.5 rounded-xl border border-[#E5E5E0] bg-[#F7F7F5] text-sm text-[#141513]"
                />
              </div>
            </div>

            {!configured && (
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-passcode-confirm"
                  className="block text-xs font-semibold text-[#141513]"
                >
                  تکرار رمز عبور ادمین
                </label>
                <input
                  id="admin-passcode-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E5E5E0] bg-[#F7F7F5] text-sm text-[#141513]"
                />
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-55"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{configured ? "ورود و باز کردن کنسول لاگ" : "ثبت رمز و ورود ادمین"}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
