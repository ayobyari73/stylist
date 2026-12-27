import { useState } from "react";
import { Camera, ChevronLeft, FileBarChart2, Trash2 } from "lucide-react";
import { FACE_SHAPES, formatFaNumber } from "../data/faceShapes";
import { FaceShapeId, SavedScanRecord } from "../types/face";

interface ScanHistoryProps {
  records: SavedScanRecord[];
  manualShape?: FaceShapeId | null;
  onOpenReport?: () => void;
  onSelectRecord: (record: SavedScanRecord) => void;
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
  onStartNewScan: () => void;
}

function formatPersianDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function ScanHistory({
  records,
  manualShape = null,
  onOpenReport,
  onSelectRecord,
  onDeleteRecord,
  onClearAll,
  onStartNewScan,
}: ScanHistoryProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);

  if (records.length === 0) {
    const manualMeta = manualShape ? FACE_SHAPES[manualShape] : null;
    return (
      <div className="atelier-card rounded-3xl overflow-hidden max-w-3xl mx-auto animate-atelier-in">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-5 relative min-h-[200px] bg-[#ECE9E2]">
            <img
              src="/images/atelier-still-life.jpg"
              alt="لوازم اندازه‌گیری و استایل روی سنگ آهک گرم"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            <div className="text-xs font-semibold text-[#0F5C4D] mb-2">
              ذخیره‌سازی خصوصی روی دستگاه شما
            </div>
            <h2 className="text-xl font-extrabold text-[#161715] mb-2.5 tracking-tight">
              {manualMeta
                ? `انتخاب سریع فعال: فرم صورت ${manualMeta.nameFa}`
                : "تاریخچه اسکن‌های دوربین خالی است"}
            </h2>
            <p className="text-sm text-[#555650] leading-relaxed mb-6">
              {manualMeta
                ? "شما هم‌اکنون از انتخاب سریع استفاده کرده‌اید و گزارش اختصاصی‌تان آماده است. برای ذخیره تصویر و اندازه‌گیری دقیق‌تر در تاریخچه، یک اسکن دوربین انجام دهید."
                : "نتایج هر اسکن به‌صورت محلی روی همین مرورگر ذخیره می‌شود تا بتوانید اندازه‌گیری‌های خود را در نورها و زاویه‌های مختلف مقایسه کنید."}
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              {manualMeta && onOpenReport && (
                <button
                  type="button"
                  onClick={onOpenReport}
                  className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0F5C4D] hover:bg-[#126D5B] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                >
                  <FileBarChart2 className="w-4 h-4" />
                  <span>مشاهده گزارش فعلی</span>
                </button>
              )}
              <button
                type="button"
                onClick={onStartNewScan}
                className={`min-h-[46px] px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  manualMeta
                    ? "bg-[#F3F1EC] hover:bg-[#E7E3DA] text-[#161715]"
                    : "bg-[#0F5C4D] hover:bg-[#126D5B] text-white shadow-xs"
                }`}
              >
                <Camera className="w-4 h-4" />
                <span>{manualMeta ? "تأیید دقیق‌تر با دوربین" : "انجام اولین اسکن"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-atelier-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#161715] tracking-tight">
            تاریخچه اسکن‌های ذخیره شده
          </h1>
          <p className="text-xs sm:text-sm text-[#555650] mt-1">
            ذخیره‌شده به‌صورت محلی در مرورگر این دستگاه ({formatFaNumber(records.length)} مورد)
          </p>
        </div>

        {confirmingClear ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmingClear(false);
                onClearAll();
              }}
              className="min-h-[44px] px-3.5 rounded-xl text-xs font-semibold bg-[#991B1B] hover:bg-[#7F1D1D] text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              تأیید حذف همه
            </button>
            <button
              type="button"
              onClick={() => setConfirmingClear(false)}
              className="min-h-[44px] px-3.5 rounded-xl text-xs font-medium bg-[#EFECE6] hover:bg-[#E4E0D8] text-[#2D2F2B] transition-colors cursor-pointer whitespace-nowrap"
            >
              انصراف
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmingClear(true)}
            className="min-h-[44px] px-3.5 rounded-xl text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2] transition-colors cursor-pointer whitespace-nowrap"
          >
            پاک‌سازی همه
          </button>
        )}
      </div>

      <div className="atelier-card rounded-3xl divide-y divide-[#ECE9E2] overflow-hidden">
        {records.map((rec) => {
          const meta = FACE_SHAPES[rec.finalShape];
          const lw = rec.geometric?.metrics.lengthToWidthRatio;
          return (
            <div
              key={rec.id}
              className="flex items-center justify-between gap-4 p-4 sm:p-5 hover:bg-[#F9F8F5] transition-colors"
            >
              <button
                type="button"
                onClick={() => onSelectRecord(rec)}
                className="flex items-center gap-4 flex-1 text-right min-w-0 cursor-pointer"
              >
                <img
                  src={rec.thumbnailDataUrl}
                  alt={`اسکن فرم صورت ${meta.nameFa}`}
                  referrerPolicy="no-referrer"
                  className="w-14 h-16 rounded-xl object-cover bg-[#ECE9E2] shrink-0 border border-[#E4E0D8]"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-base font-bold text-[#141513] truncate">
                    فرم صورت {meta.nameFa}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#575854] mt-1">
                    <span className="font-mono tabular-nums text-[#0F5C4D] font-semibold">
                      اطمینان {formatFaNumber(rec.finalConfidence)}٪
                    </span>
                    {lw !== undefined && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          طول/عرض {formatFaNumber(lw, 2)}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{formatPersianDate(rec.createdAt)}</span>
                  </div>
                </div>
                <ChevronLeft className="w-4 h-4 text-[#8E9189] shrink-0 hidden sm:block" />
              </button>

              <button
                type="button"
                onClick={() => onDeleteRecord(rec.id)}
                aria-label="حذف این اسکن"
                title="حذف این اسکن"
                className="min-h-[44px] min-w-[44px] rounded-xl text-[#8E9189] hover:text-[#991B1B] hover:bg-[#FEF2F2] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
