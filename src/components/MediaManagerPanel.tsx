import { useMemo, useRef, useState } from "react";
import { Check, ImagePlus, Loader2, RotateCcw, Search, Upload } from "lucide-react";
import { BEARD_STYLES } from "../data/beardStyles";
import { GLASSES_STYLES } from "../data/glassesStyles";
import { HAIR_STYLES } from "../data/hairStyles";
import { formatFaNumber } from "../data/faceShapes";
import {
  formatBytesKb,
  generateResponsiveWebpVariants,
  MediaGroup,
  ResponsiveVariantsBundle,
  upsertMediaEntryLocal,
  useMediaManifest,
  mediaRegistryId,
} from "../lib/mediaRegistry";
import { BeardDiagram } from "./BeardDiagram";
import { GlassesDiagram } from "./GlassesDiagram";
import { HairDiagram } from "./HairDiagram";

interface MediaSlotDef {
  group: MediaGroup;
  key: string;
  labelFa: string;
  subtitle: string;
  defaultSrc?: string;
}

const BANNER_SLOTS: MediaSlotDef[] = [
  { group: "banner", key: "hero_scanner", labelFa: "بنر اصلی صفحه اسکن", subtitle: "Hero Scanner", defaultSrc: "/images/hero-scanner.jpg" },
  { group: "banner", key: "glasses_hero", labelFa: "بنر راهنمای عینک", subtitle: "Glasses Hero", defaultSrc: "/images/glasses-hero.jpg" },
  { group: "banner", key: "beard_hero", labelFa: "بنر مدل‌های ریش", subtitle: "Beard Hero", defaultSrc: "/images/beard-hero.jpg" },
  { group: "banner", key: "hair_hero", labelFa: "بنر مدل‌های مو", subtitle: "Hair Hero", defaultSrc: "/images/hair-hero.jpg" },
  { group: "banner", key: "atlas_hero", labelFa: "بنر اطلس فرم صورت", subtitle: "Atlas Hero", defaultSrc: "/images/atlas-hero.jpg" },
  { group: "banner", key: "atelier_still_life", labelFa: "تصویر پیش‌نمایش گزارش خالی", subtitle: "Atelier Still Life", defaultSrc: "/images/atelier-still-life.jpg" },
  { group: "banner", key: "shape_oval", labelFa: "پرتره فرم صورت بیضی", subtitle: "Oval", defaultSrc: "/images/shape-oval.jpg" },
  { group: "banner", key: "shape_round", labelFa: "پرتره فرم صورت گرد", subtitle: "Round", defaultSrc: "/images/shape-round.jpg" },
  { group: "banner", key: "shape_square", labelFa: "پرتره فرم صورت مربعی", subtitle: "Square", defaultSrc: "/images/shape-square.jpg" },
  { group: "banner", key: "shape_oblong", labelFa: "پرتره فرم صورت کشیده", subtitle: "Oblong", defaultSrc: "/images/shape-oblong.jpg" },
  { group: "banner", key: "shape_heart", labelFa: "پرتره فرم صورت قلبی", subtitle: "Heart", defaultSrc: "/images/shape-heart.jpg" },
  { group: "banner", key: "shape_diamond", labelFa: "پرتره فرم صورت لوزی", subtitle: "Diamond", defaultSrc: "/images/shape-diamond.jpg" },
  { group: "banner", key: "shape_triangle", labelFa: "پرتره فرم صورت مثلثی", subtitle: "Triangle" },
];

interface MediaManagerPanelProps {
  adminToken: string;
  onSessionExpired: () => void;
}

export function MediaManagerPanel({ adminToken, onSessionExpired }: MediaManagerPanelProps) {
  const manifest = useMediaManifest();
  const [activeGroup, setActiveGroup] = useState<MediaGroup>("glasses");
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState<Record<string, ResponsiveVariantsBundle>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const targetSlotRef = useRef<MediaSlotDef | null>(null);

  const allSlotsByGroup = useMemo<Record<MediaGroup, MediaSlotDef[]>>(
    () => ({
      glasses: GLASSES_STYLES.map((g) => ({
        group: "glasses",
        key: g.key,
        labelFa: g.nameFa,
        subtitle: g.englishName,
      })),
      beard: BEARD_STYLES.map((b) => ({
        group: "beard",
        key: b.key,
        labelFa: b.nameFa,
        subtitle: b.englishName,
      })),
      hair: HAIR_STYLES.map((h) => ({
        group: "hair",
        key: h.key,
        labelFa: h.nameFa,
        subtitle: h.englishName,
      })),
      banner: BANNER_SLOTS,
    }),
    []
  );

  const groupTabs: { id: MediaGroup; label: string; count: number }[] = [
    { id: "glasses", label: "عینک", count: allSlotsByGroup.glasses.length },
    { id: "beard", label: "ریش و سبیل", count: allSlotsByGroup.beard.length },
    { id: "hair", label: "مدل مو", count: allSlotsByGroup.hair.length },
    { id: "banner", label: "بنرها و فرم‌ها", count: allSlotsByGroup.banner.length },
  ];

  const customCount = Object.keys(manifest.entries).length;

  const visibleSlots = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allSlotsByGroup[activeGroup];
    if (!q) return list;
    return list.filter(
      (slot) =>
        slot.labelFa.toLowerCase().includes(q) ||
        slot.subtitle.toLowerCase().includes(q) ||
        slot.key.toLowerCase().includes(q)
    );
  }, [activeGroup, allSlotsByGroup, query]);

  const handlePickFile = (slot: MediaSlotDef) => {
    targetSlotRef.current = slot;
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const slot = targetSlotRef.current;
    if (!file || !slot) return;
    const id = mediaRegistryId(slot.group, slot.key);
    setBusyId(id);
    setFeedbackMsg(null);
    try {
      const variants = await generateResponsiveWebpVariants(file);
      setPending((prev) => ({ ...prev, [id]: variants }));
    } catch (err) {
      setFeedbackMsg({
        type: "err",
        text: err instanceof Error ? err.message : "خطا در آماده‌سازی تصویر.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSlot = async (slot: MediaSlotDef) => {
    const id = mediaRegistryId(slot.group, slot.key);
    const bundle = pending[id];
    if (!bundle) return;
    setBusyId(id);
    setFeedbackMsg(null);
    try {
      const res = await fetch("/api/admin/media", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          group: slot.group,
          key: slot.key,
          mobileDataUrl: bundle.mobile.dataUrl,
          tabletDataUrl: bundle.tablet.dataUrl,
          desktopDataUrl: bundle.desktop.dataUrl,
        }),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.entry) {
        setFeedbackMsg({ type: "err", text: data?.error || "ذخیره تصویر ناموفق بود." });
        return;
      }
      upsertMediaEntryLocal(slot.group, slot.key, data.entry);
      setPending((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setFeedbackMsg({
        type: "ok",
        text: `عکس «${slot.labelFa}» در ۳ نسخه سبک موبایل/تبلت/لپ‌تاپ ثبت شد.`,
      });
    } catch {
      setFeedbackMsg({ type: "err", text: "خطا در ارتباط با سرور برای ذخیره تصویر." });
    } finally {
      setBusyId(null);
    }
  };

  const handleResetSlot = async (slot: MediaSlotDef) => {
    const id = mediaRegistryId(slot.group, slot.key);
    if (pending[id]) {
      setPending((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      return;
    }
    setBusyId(id);
    setFeedbackMsg(null);
    try {
      const res = await fetch(`/api/admin/media/${slot.group}/${encodeURIComponent(slot.key)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      if (!res.ok) {
        setFeedbackMsg({ type: "err", text: "بازگردانی به تصویر پیش‌فرض ناموفق بود." });
        return;
      }
      upsertMediaEntryLocal(slot.group, slot.key, null);
      setFeedbackMsg({
        type: "ok",
        text: `تصویر «${slot.labelFa}» به حالت پیش‌فرض برگشت.`,
      });
    } catch {
      setFeedbackMsg({ type: "err", text: "خطا در ارتباط با سرور." });
    } finally {
      setBusyId(null);
    }
  };

  const renderFallbackPreview = (slot: MediaSlotDef) => {
    if (slot.group === "glasses") {
      return <GlassesDiagram frameKey={slot.key as never} active className="w-24 h-14" />;
    }
    if (slot.group === "beard") {
      return <BeardDiagram styleKey={slot.key as never} active className="w-16 h-20" />;
    }
    if (slot.group === "hair") {
      return <HairDiagram styleKey={slot.key as never} active className="w-16 h-20" />;
    }
    if (slot.defaultSrc) {
      return (
        <img
          src={slot.defaultSrc}
          alt={slot.labelFa}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover"
        />
      );
    }
    return <span className="text-[11px] text-[#6B6D67]">بدون تصویر پیش‌فرض</span>;
  };

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        data-log-ignore="true"
        onChange={handleFileChange}
      />

      <section className="bg-white rounded-2xl border border-[#E5E5E0] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#141513] inline-flex items-center gap-2">
              <ImagePlus className="w-4 h-4 text-[#0F5C4D]" />
              <span>مدیریت عکس‌ها و بهینه‌سازی خودکار WebP</span>
            </h2>
            <p className="text-xs text-[#6B6D67] mt-1 leading-relaxed">
              هر عکسی که انتخاب کنید، خودکار داخل مرورگر به ۳ نسخه سبک{" "}
              <span className="font-semibold text-[#141513]">موبایل (480px)</span>،{" "}
              <span className="font-semibold text-[#141513]">تبلت (768px)</span> و{" "}
              <span className="font-semibold text-[#141513]">لپ‌تاپ (1200px)</span>{" "}
              با فرمت WebP و Lazy Loading تبدیل و ذخیره می‌شود.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#EDF4F2] border border-[#CBE0D9] text-[11px] font-bold text-[#0F5C4D] whitespace-nowrap">
            {formatFaNumber(customCount)} عکس اختصاصی ثبت‌شده
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {groupTabs.map((tab) => {
              const active = activeGroup === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-log-ignore="true"
                  onClick={() => setActiveGroup(tab.id)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-[#141513] text-white"
                      : "bg-[#F2F2EE] text-[#2D2F2B] hover:bg-[#E7E7E1]"
                  }`}
                >
                  {tab.label} ({formatFaNumber(tab.count)})
                </button>
              );
            })}
          </div>

          <div className="relative sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#6B6D67] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجو در نام فارسی یا انگلیسی..."
              className="w-full min-h-[38px] pr-8 pl-3 rounded-xl border border-[#E5E5E0] bg-[#F7F7F5] text-xs text-[#141513] placeholder:text-[#8E9189]"
            />
          </div>
        </div>

        {feedbackMsg && (
          <div
            className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold ${
              feedbackMsg.type === "ok"
                ? "bg-[#EDF4F2] border border-[#CBE0D9] text-[#0F5C4D]"
                : "bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B]"
            }`}
          >
            {feedbackMsg.text}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {visibleSlots.map((slot) => {
          const id = mediaRegistryId(slot.group, slot.key);
          const savedEntry = manifest.entries[id];
          const draft = pending[id];
          const isBusy = busyId === id;

          return (
            <article
              key={id}
              className={`rounded-2xl bg-white border overflow-hidden flex flex-col justify-between transition-colors ${
                draft ? "border-[#A87F43]" : savedEntry ? "border-[#0F5C4D]/45" : "border-[#E5E5E0]"
              }`}
            >
              <div>
                <div className="relative h-36 bg-[#F2EFE9] flex items-center justify-center overflow-hidden p-2">
                  {draft ? (
                    <img
                      src={draft.mobile.dataUrl}
                      alt={slot.labelFa}
                      className={`w-full h-full ${slot.group === "banner" ? "object-cover" : "object-contain"}`}
                    />
                  ) : savedEntry ? (
                    <img
                      src={savedEntry.mobile}
                      alt={slot.labelFa}
                      loading="lazy"
                      decoding="async"
                      className={`w-full h-full ${slot.group === "banner" ? "object-cover" : "object-contain"}`}
                    />
                  ) : (
                    renderFallbackPreview(slot)
                  )}

                  <span
                    className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      draft
                        ? "bg-[#A87F43] text-white"
                        : savedEntry
                          ? "bg-[#0F5C4D] text-white"
                          : "bg-white/90 text-[#575854] border border-[#E4E0D8]"
                    }`}
                  >
                    {draft ? "آماده ثبت" : savedEntry ? "عکس اختصاصی" : "پیش‌فرض"}
                  </span>
                </div>

                <div className="p-3.5 space-y-1.5">
                  <div className="text-sm font-bold text-[#141513] leading-snug">{slot.labelFa}</div>
                  <div className="text-[11px] font-mono text-[#6B6D67]" dir="ltr">
                    {slot.subtitle}
                  </div>

                  {draft ? (
                    <div className="pt-1.5 text-[11px] text-[#8B632B] font-mono grid grid-cols-3 gap-1 text-center" dir="ltr">
                      <span className="px-1.5 py-1 rounded-lg bg-[#FEF6E7]">M {formatBytesKb(draft.mobile.bytes)}</span>
                      <span className="px-1.5 py-1 rounded-lg bg-[#FEF6E7]">T {formatBytesKb(draft.tablet.bytes)}</span>
                      <span className="px-1.5 py-1 rounded-lg bg-[#FEF6E7]">D {formatBytesKb(draft.desktop.bytes)}</span>
                    </div>
                  ) : savedEntry ? (
                    <div className="pt-1.5 text-[11px] text-[#0F5C4D] font-mono grid grid-cols-3 gap-1 text-center" dir="ltr">
                      <span className="px-1.5 py-1 rounded-lg bg-[#EDF4F2]">M {formatBytesKb(savedEntry.mobileBytes)}</span>
                      <span className="px-1.5 py-1 rounded-lg bg-[#EDF4F2]">T {formatBytesKb(savedEntry.tabletBytes)}</span>
                      <span className="px-1.5 py-1 rounded-lg bg-[#EDF4F2]">D {formatBytesKb(savedEntry.desktopBytes)}</span>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="px-3.5 pb-3.5 flex items-center gap-2">
                {draft ? (
                  <>
                    <button
                      type="button"
                      data-log-ignore="true"
                      disabled={isBusy}
                      onClick={() => handleSaveSlot(slot)}
                      className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#0F5C4D] hover:bg-[#13725F] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                      <span>ثبت نهایی</span>
                    </button>
                    <button
                      type="button"
                      data-log-ignore="true"
                      disabled={isBusy}
                      onClick={() => handleResetSlot(slot)}
                      className="min-h-[38px] px-3 rounded-xl bg-[#F2F2EE] hover:bg-[#E7E7E1] text-[#2D2F2B] text-xs font-semibold cursor-pointer"
                    >
                      انصراف
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      data-log-ignore="true"
                      disabled={isBusy}
                      onClick={() => handlePickFile(slot)}
                      className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#EDF4F2] hover:bg-[#DCEBE6] text-[#0F5C4D] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                      <span>{savedEntry ? "تغییر عکس" : "آپلود عکس"}</span>
                    </button>
                    {savedEntry && (
                      <button
                        type="button"
                        data-log-ignore="true"
                        disabled={isBusy}
                        onClick={() => handleResetSlot(slot)}
                        title="بازگشت به تصویر پیش‌فرض"
                        aria-label={`بازگشت ${slot.labelFa} به پیش‌فرض`}
                        className="min-h-[38px] w-10 rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#991B1B] inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
