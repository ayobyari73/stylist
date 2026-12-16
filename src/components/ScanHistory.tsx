import { useState } from "react";
import { Camera, ChevronLeft, Trash2 } from "lucide-react";
import { FACE_SHAPES, formatFaNumber } from "../data/faceShapes";
import { SavedScanRecord } from "../types/face";

interface ScanHistoryProps {
  records: SavedScanRecord[];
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
  onSelectRecord,
  onDeleteRecord,
  onClearAll,
  onStartNewScan,
}: ScanHistoryProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);

  if (records.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-[#E5E5E0] p-8 sm:p-14 text-center max-w-2xl mx-auto">
        <div className="w-14 h-14 rounded-2xl bg-[#F2F2EE] text-[#2D2F2B] flex items-center justify-center mx-auto mb-5">
          <Camera className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-[#141513] mb-2">
          تاریخچه اسکن‌ها خالی است
        </h2>
        <p className="text-sm text-[#575854] leading-relaxed max-w-md mx-auto mb-6">
          نتایج هر اسکن به‌صورت خصوصی روی همین دستگاه ذخیره می‌شود تا بتوانید اندازه‌گیری‌های خود را در نورها و زاویه‌های مختلف مقایسه کنید.
        </p>
        <button
          type="button"
          onClick={onStartNewScan}
          className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          انجام اولین اسکن
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#141513] tracking-tight">
            تاریخچه اسکن‌های ذخیره شده
          </h1>
          <p className="text-xs sm:text-sm text-[#575854] mt-1">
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
              className="min-h-[44px] px-3.5 rounded-xl text-xs font-medium bg-[#F2F2EE] hover:bg-[#E7E7E1] text-[#2D2F2B] transition-colors cursor-pointer whitespace-nowrap"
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

      <div className="bg-white rounded-3xl border border-[#E5E5E0] divide-y divide-[#EFEFEA] overflow-hidden">
        {records.map((rec) => {
          const meta = FACE_SHAPES[rec.finalShape];
          const lw = rec.geometric?.metrics.lengthToWidthRatio;
          return (
            <div
              key={rec.id}
              className="flex items-center justify-between gap-4 p-4 sm:p-5 hover:bg-[#FAFAF8] transition-colors"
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
                  className="w-14 h-16 rounded-xl object-cover bg-[#141513] shrink-0 border border-[#E5E5E0]"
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
