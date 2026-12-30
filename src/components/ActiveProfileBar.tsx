import { Camera, FileBarChart2 } from "lucide-react";
import { FACE_SHAPES, formatFaNumber } from "../data/faceShapes";
import { FaceShapeId, StylePreference, UserProfile, isChildUser } from "../types/face";

interface ActiveProfileBarProps {
  shape: FaceShapeId | null;
  stylePreference: StylePreference;
  userProfile?: UserProfile | null;
  onOpenReport?: () => void;
  onStartScan: () => void;
}

const STYLE_LABEL: Record<StylePreference, string> = {
  male: "مردانه",
  female: "زنانه",
  neutral: "عمومی",
};

export function ActiveProfileBar({
  shape,
  stylePreference,
  userProfile = null,
  onOpenReport,
  onStartScan,
}: ActiveProfileBarProps) {
  if (!shape) return null;
  const meta = FACE_SHAPES[shape];
  const isChild = isChildUser(userProfile);
  const audienceLabel = userProfile
    ? isChild
      ? `کودک · ${formatFaNumber(userProfile.age)} سال`
      : `${userProfile.gender === "female" ? "خانم" : "آقا"} · ${formatFaNumber(userProfile.age)} سال`
    : `سبک ${STYLE_LABEL[stylePreference]}`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 rounded-2xl bg-[#EDF4F2] border border-[#CBE0D9] text-xs sm:text-sm">
      <div className="flex flex-wrap items-center gap-2 text-[#0F5C4D]">
        <span className="w-2 h-2 rounded-full bg-[#0F5C4D] shrink-0" />
        <span className="font-medium text-[#2D2F2B]">
          {userProfile?.name && userProfile.name !== "کاربر"
            ? `پروفایل ${userProfile.name}:`
            : "پروفایل فعال شما:"}
        </span>
        <span className="font-bold text-[#0F5C4D]">صورت {meta.nameFa}</span>
        <span className="text-[#8DA8A1]" aria-hidden="true">·</span>
        <span className="font-medium text-[#3F413C]">{audienceLabel}</span>
      </div>

      <div className="flex items-center gap-2">
        {onOpenReport && (
          <button
            type="button"
            onClick={onOpenReport}
            className="min-h-[34px] px-3 rounded-lg bg-white/85 hover:bg-white border border-[#CBE0D9] text-xs font-semibold text-[#0F5C4D] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileBarChart2 className="w-3.5 h-3.5" />
            <span>گزارش من</span>
          </button>
        )}
        <button
          type="button"
          onClick={onStartScan}
          className="min-h-[34px] px-3 rounded-lg hover:bg-white/70 text-xs font-semibold text-[#2D2F2B] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Camera className="w-3.5 h-3.5" />
          <span>اسکن جدید</span>
        </button>
      </div>
    </div>
  );
}
