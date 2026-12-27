import {
  BalanceGoal,
  BrowWidthType,
  FaceShapeId,
  GlassesFrameKey,
  VisualWeight,
} from "../types/face";

export type GlassesUsageCategory = "optical" | "sun" | "both";
export type GlassesMaterialCategory = "acetate" | "metal" | "mixed" | "rimless";
export type GlassesWeightFilter = "minimal" | "medium" | "bold";
export type GlassesWidthFilter = "narrow" | "medium" | "wide";
export type GlassesCategoryId =
  | "g_rectangular"
  | "g_classic"
  | "g_browline"
  | "g_round"
  | "g_cateye_rimless"
  | "g_aviator";

export interface GlassesCategoryMeta {
  id: GlassesCategoryId;
  labelFa: string;
  shortLabelFa: string;
  keywords: string[];
}

export const GLASSES_CATEGORIES: GlassesCategoryMeta[] = [
  { id: "g_rectangular", labelFa: "زاویه‌دار و مستطیلی", shortLabelFa: "مستطیلی و مربعی", keywords: ["مستطیلی", "مربعی", "چارگوش", "اسپرت", "Shield"] },
  { id: "g_classic", labelFa: "کلاسیک همه‌کاره", shortLabelFa: "کلاسیک و ویفرر", keywords: ["ویفرر", "کائوچویی", "پانتو", "کی‌هول", "ولینگتون"] },
  { id: "g_browline", labelFa: "نیم‌فریم و ابرویی", shortLabelFa: "کلاب‌مستر و ابرویی", keywords: ["کلاب‌مستر", "کلاب‌راند", "ابرویی", "Browline"] },
  { id: "g_round", labelFa: "گرد و بیضی", shortLabelFa: "گرد و بیضی", keywords: ["گرد", "بیضی", "لنون", "سیم‌فلزی"] },
  { id: "g_cateye_rimless", labelFa: "بالاکشیده، هندسی و گریف", shortLabelFa: "گربه‌ای و گریف", keywords: ["گربه‌ای", "پروانه‌ای", "شش‌ضلعی", "بدون فریم", "گریف"] },
  { id: "g_aviator", labelFa: "خلبانی و دوپل", shortLabelFa: "خلبانی و دوپل", keywords: ["خلبانی", "اشکی", "دوپل", "ناویگیتور", "کاراوان"] },
];

export interface GlassesStyleCatalogItem {
  key: GlassesFrameKey;
  nameFa: string;
  englishName: string;
  categoryId: GlassesCategoryId;
  categoryLabelFa: string;
  genderPriority: "male" | "female" | "unisex";
  usageCategory: GlassesUsageCategory;
  usageLabelFa: string;
  materialCategory: GlassesMaterialCategory;
  materialLabelFa: string;
  frameVibeFa: string;
  vibeSeenAsFa: string;
  keywords: string[];
  visualWeight: VisualWeight;
  browFit: BrowWidthType[];
  solvesGoals: BalanceGoal[];
  conflictsWithGoals: BalanceGoal[];
  avoidSmallEyes?: boolean;
  avoidLargeEyes?: boolean;
  avoidHighRx?: boolean;
  supportsLowBridge?: boolean;
  bestFor: FaceShapeId[];
  goodFor: FaceShapeId[];
  avoidFor: FaceShapeId[];
  lensSizeGuide: string;
  bridgeGuide: string;
  bridgeTypeFa?: string;
  rimThicknessMm: string;
  dontDoFa: string;
  description: string;
  shapeBenefit: Partial<Record<FaceShapeId, string>>;
  avoidReason?: Partial<Record<FaceShapeId, string>>;
  // --- Backward-compatible aliases for GlassesAdvisor ---
  usage: GlassesUsageCategory;
  frameWeight: GlassesWeightFilter;
  recommendedWidths: GlassesWidthFilter[];
  styleVibeFa: string;
  lensWidthMm: string;
  bridgeMm: string;
  templeMm: string;
  widthLabelFa: string;
  thicknessLabelFa: string;
  bridgeAndFitTip: string;
  materialAndColorTip: string;
}

const mk = (
  x: Omit<
    GlassesStyleCatalogItem,
    | "frameVibeFa" | "usageCategory" | "usageLabelFa" | "lensSizeGuide" | "bridgeGuide"
    | "shapeBenefit" | "avoidReason" | "usage" | "frameWeight" | "recommendedWidths"
    | "styleVibeFa" | "lensWidthMm" | "bridgeMm" | "templeMm" | "widthLabelFa"
    | "thicknessLabelFa" | "bridgeAndFitTip" | "materialAndColorTip"
  > &
    Partial<Pick<GlassesStyleCatalogItem, "frameVibeFa" | "usageCategory" | "usageLabelFa" | "lensSizeGuide" | "bridgeGuide" | "shapeBenefit" | "avoidReason">>
): GlassesStyleCatalogItem => {
  const vibe = x.vibeSeenAsFa.replace(/^این مدل باعث میشه\s*/, "").replace(/\s*دیده بشی\.?$/, "");
  const usage = x.usageCategory ?? "both";
  const widths: GlassesWidthFilter[] =
    x.key === "micro_round" || x.key === "slim_rect" || x.key === "oval_slim"
      ? ["narrow", "medium"]
      : x.key === "oversized_square" || x.key === "oversized_round" || x.key === "butterfly" || x.key === "shield_sport"
        ? ["medium", "wide"]
        : ["narrow", "medium", "wide"];
  const lensWidthMm =
    x.key === "micro_round" || x.key === "slim_rect" ? "47–50" :
    x.key === "oversized_square" || x.key === "oversized_round" || x.key === "butterfly" ? "53–56" : "50–53";
  return {
    frameVibeFa: vibe,
    usageCategory: usage,
    usageLabelFa: x.usageLabelFa ?? "طبی و آفتابی",
    lensSizeGuide: `عرض لنز ${lensWidthMm} میلی‌متر (هم‌عرض گونه)`,
    bridgeGuide: x.bridgeTypeFa ?? "پل ۱۶ تا ۱۸ میلی‌متر",
    shapeBenefit: {},
    usage,
    frameWeight: x.visualWeight === "light" ? "minimal" : x.visualWeight,
    recommendedWidths: widths,
    styleVibeFa: vibe,
    lensWidthMm,
    bridgeMm: x.key === "panto" ? "18–20" : "16–18",
    templeMm: "140–145",
    widthLabelFa: widths.includes("wide") && !widths.includes("narrow") ? "متوسط تا پهن" : widths.includes("narrow") && !widths.includes("wide") ? "باریک تا متوسط" : "همه عرض‌ها",
    thicknessLabelFa: x.rimThicknessMm,
    materialAndColorTip: `${x.materialLabelFa} · ضخامت ${x.rimThicknessMm}`,
    bridgeAndFitTip: x.bridgeTypeFa
      ? `${x.bridgeTypeFa}؛ لبه بالای فریم هم‌راستای خط ابرو باشد.`
      : "عرض کل فریم هم‌عرض گونه و لبه بالایی هم‌راستای ابرو باشد.",
    ...x,
  };
};

export const GLASSES_STYLES: GlassesStyleCatalogItem[] = [
  // ===== کتگوری ۱: زاویه‌دار و مستطیلی (۶ مدل) =====
  mk({
    key: "rectangular", nameFa: "فریم مستطیلی کلاسیک", englishName: "Classic Rectangular",
    categoryId: "g_rectangular", categoryLabelFa: "مستطیلی و مربعی", genderPriority: "unisex",
    materialCategory: "acetate", materialLabelFa: "کائوچویی متوسط", rimThicknessMm: "۲ تا ۳.۵ mm",
    keywords: ["مستطیلی", "چارگوش", "کلاسیک", "Rectangular"], visualWeight: "medium",
    browFit: ["thin", "medium", "thick"], solvesGoals: ["define_jaw_angles"], conflictsWithGoals: ["soften_jaw_angles"],
    supportsLowBridge: true, bestFor: ["round", "oval"], goodFor: ["heart"], avoidFor: ["square", "oblong"],
    dontDoFa: "روی صورت مربعی با فک تیز زاویه صورت رو زیادتر می‌کنه.",
    vibeSeenAsFa: "این مدل باعث میشه منظم، باهوش و حرفه‌ای دیده بشی.",
    description: "ساختاردهی دقیق و زاویه‌دار به صورت‌های گرد و متعادل.",
  }),
  mk({
    key: "slim_rect", nameFa: "فریم مستطیلی باریک", englishName: "Slim Rectangular",
    categoryId: "g_rectangular", categoryLabelFa: "مستطیلی و مربعی", genderPriority: "unisex",
    materialCategory: "metal", materialLabelFa: "فلزی ظریف", rimThicknessMm: "۱ تا ۲ mm",
    keywords: ["مستطیلی باریک", "ظریف", "Slim Rect"], visualWeight: "light",
    browFit: ["thin", "medium"], solvesGoals: ["define_jaw_angles", "lengthen_upper_third"], conflictsWithGoals: ["break_long_midface"],
    supportsLowBridge: true, bestFor: ["round", "oval"], goodFor: ["diamond"], avoidFor: ["oblong"],
    dontDoFa: "روی میانه صورت بلند لنز باریک کشیدگی رو بیشتر می‌کنه.",
    vibeSeenAsFa: "این مدل باعث میشه تیزبین، مرتب و به‌روز دیده بشی.",
    description: "عالی برای صورت‌های کوچک و ظریف بدون سنگینی روی بینی.",
  }),
  mk({
    key: "classic_square", nameFa: "فریم مربعی کلاسیک", englishName: "Classic Square",
    categoryId: "g_rectangular", categoryLabelFa: "مستطیلی و مربعی", genderPriority: "male",
    materialCategory: "acetate", materialLabelFa: "کائوچویی متوسط", rimThicknessMm: "۲.۵ تا ۴ mm",
    keywords: ["مربعی", "چارگوش مردانه", "Classic Square"], visualWeight: "medium",
    browFit: ["medium", "thick"], solvesGoals: ["define_jaw_angles", "break_long_midface"], conflictsWithGoals: ["soften_jaw_angles"],
    bestFor: ["round", "oval", "oblong"], goodFor: [], avoidFor: ["square"],
    dontDoFa: "روی فک خیلی مربعی خطوط تیز دو برابر میشن.",
    vibeSeenAsFa: "این مدل باعث میشه مطمئن، محکم و خوش‌استایل دیده بشی.",
    description: "شکستن گردی گونه با ارتفاع متعادل شیشه.",
  }),
  mk({
    key: "oversized_square", nameFa: "فریم مربعی بزرگ", englishName: "Oversized Square",
    categoryId: "g_rectangular", categoryLabelFa: "مستطیلی و مربعی", genderPriority: "female",
    usageCategory: "sun", usageLabelFa: "آفتابی و فشن",
    materialCategory: "acetate", materialLabelFa: "کائوچویی پهن", rimThicknessMm: "۳.۵ تا ۵ mm",
    keywords: ["فریم بزرگ", "مربعی بزرگ", "اُوِرسایز", "Oversized"], visualWeight: "bold",
    browFit: ["medium", "thick"], solvesGoals: ["break_long_midface", "shorten_upper_third"], conflictsWithGoals: ["lengthen_upper_third"],
    avoidSmallEyes: true, avoidHighRx: true, bestFor: ["oblong", "oval", "round"], goodFor: [], avoidFor: ["heart"],
    dontDoFa: "روی چشم‌های ریز یا شماره طبی بالا (لبه شیشه ضخیم میشه) نخر.",
    vibeSeenAsFa: "این مدل باعث میشه شیک‌پوش، پرجسارت و خاص دیده بشی.",
    description: "کوتاه کردن یک‌سوم میانی و صورت‌های کشیده با استایل پرقدرت.",
  }),
  mk({
    key: "half_rim_rect", nameFa: "نیم‌فریم مستطیلی", englishName: "Half-Rim Rectangular",
    categoryId: "g_rectangular", categoryLabelFa: "مستطیلی و مربعی", genderPriority: "male",
    usageCategory: "optical", usageLabelFa: "طبی و اداری",
    materialCategory: "mixed", materialLabelFa: "ترکیب فلز و لبه بالا", rimThicknessMm: "۱.۵ تا ۲.۵ mm",
    keywords: ["نیم فریم", "اداری", "Half-Rim"], visualWeight: "light",
    browFit: ["thin", "medium"], solvesGoals: ["define_jaw_angles", "lengthen_upper_third"], conflictsWithGoals: [],
    supportsLowBridge: true, bestFor: ["oval", "round", "triangle"], goodFor: ["diamond"], avoidFor: ["oblong"],
    dontDoFa: "با ابروی خیلی پهن بهتره لبه بالایی کمی مشخص‌تر باشه.",
    vibeSeenAsFa: "این مدل باعث میشه رسمی، آراسته و قابل‌اعتماد دیده بشی.",
    description: "وزن‌دهی ظریف به خط ابرو و سبک نگه داشتن گونه.",
  }),
  mk({
    key: "shield_sport", nameFa: "شیلد ورزشی یک‌تکه", englishName: "Sport Shield",
    categoryId: "g_rectangular", categoryLabelFa: "مستطیلی و مربعی", genderPriority: "unisex",
    usageCategory: "sun", usageLabelFa: "آفتابی ورزشی",
    materialCategory: "acetate", materialLabelFa: "پلی‌کربنات سبک", rimThicknessMm: "۲ mm",
    keywords: ["اسپرت", "ورزشی", "شیلد", "Shield"], visualWeight: "bold",
    browFit: ["thin", "medium", "thick"], solvesGoals: ["break_long_midface"], conflictsWithGoals: [],
    avoidHighRx: true, supportsLowBridge: true, bestFor: ["oval", "round", "oblong"], goodFor: ["square"], avoidFor: [],
    dontDoFa: "برای استفاده رسمی روزمره انتخاب مناسبی نیست.",
    vibeSeenAsFa: "این مدل باعث میشه پرانرژی، آماده و سرحال دیده بشی.",
    description: "خط افقی پیوسته و ضدلغزش برای فعالیت‌های ورزشی.",
  }),

  // ===== کتگوری ۲: کلاسیک همه‌کاره (۶ مدل) =====
  mk({
    key: "wayfarer", nameFa: "فریم ویفرر کلاسیک", englishName: "Classic Wayfarer",
    categoryId: "g_classic", categoryLabelFa: "کلاسیک و ویفرر", genderPriority: "unisex",
    materialCategory: "acetate", materialLabelFa: "کائوچویی متوسط", rimThicknessMm: "۲.۵ تا ۳.۵ mm",
    keywords: ["ویفرر", "کائوچویی", "کلاسیک", "Wayfarer"], visualWeight: "medium",
    browFit: ["medium", "thick"], solvesGoals: ["define_jaw_angles", "break_long_midface"], conflictsWithGoals: [],
    bestFor: ["oval", "round", "oblong"], goodFor: ["heart", "diamond"], avoidFor: [],
    dontDoFa: "روی چشم‌های ریز و پیشانی کوتاه نسخه ظریف‌تر (`New Wayfarer`) بهتره.",
    vibeSeenAsFa: "این مدل باعث میشه راحت، بااعتمادبه‌نفس و همیشه‌مد دیده بشی.",
    description: "خط ابروی صاف و عرض مطمئن؛ هماهنگ با اغلب چهره‌ها.",
  }),
  mk({
    key: "new_wayfarer", nameFa: "ویفرر زاویه‌دار و سبک", englishName: "New Wayfarer",
    categoryId: "g_classic", categoryLabelFa: "کلاسیک و ویفرر", genderPriority: "unisex",
    materialCategory: "acetate", materialLabelFa: "کائوچویی نرم", rimThicknessMm: "۲ تا ۳ mm",
    keywords: ["نیو ویفرر", "ویفرر سبک", "New Wayfarer"], visualWeight: "light",
    browFit: ["thin", "medium"], solvesGoals: ["define_jaw_angles"], conflictsWithGoals: [],
    bestFor: ["oval", "round", "heart", "diamond"], goodFor: ["square"], avoidFor: [],
    dontDoFa: "روی چهره خیلی درشت ممکنه کمی کوچیک دیده بشه.",
    vibeSeenAsFa: "این مدل باعث میشه دوستانه، خوش‌برخورد و مرتب دیده بشی.",
    description: "نرم‌تر و سبک‌تر از ویفرر اصلی؛ عالی برای صورت‌های کوچک و متوسط.",
  }),
  mk({
    key: "d_frame", nameFa: "فریم D-Frame ضخیم", englishName: "D-Frame",
    categoryId: "g_classic", categoryLabelFa: "کلاسیک و ویفرر", genderPriority: "male",
    materialCategory: "acetate", materialLabelFa: "کائوچویی ضخیم", rimThicknessMm: "۳ تا ۴ mm",
    keywords: ["دی فریم", "کائوچویی ضخیم", "D-Frame"], visualWeight: "bold",
    browFit: ["medium", "thick"], solvesGoals: ["break_long_midface", "shorten_lower_third"], conflictsWithGoals: ["lengthen_upper_third"],
    avoidSmallEyes: true, bestFor: ["oval", "oblong", "round"], goodFor: ["triangle"], avoidFor: ["square"],
    dontDoFa: "با ریش بلند و ضخیم هم‌زمان نپوش تا صورتت شلوغ نشه.",
    vibeSeenAsFa: "این مدل باعث میشه خوش‌ذوق، جدی و امروزی دیده بشی.",
    description: "بالای صاف + پایین گرد؛ تعادل عالی برای صورت‌های بیضی و کشیده.",
  }),
  mk({
    key: "wellington", nameFa: "فریم ولینگتون", englishName: "Wellington",
    categoryId: "g_classic", categoryLabelFa: "کلاسیک و ویفرر", genderPriority: "male",
    materialCategory: "acetate", materialLabelFa: "کائوچویی متوسط", rimThicknessMm: "۲.۵ تا ۳.۵ mm",
    keywords: ["ولینگتون", "عمیق کلاسیک", "Wellington"], visualWeight: "medium",
    browFit: ["medium", "thick"], solvesGoals: ["break_long_midface", "add_side_width"], conflictsWithGoals: [],
    bestFor: ["oblong", "oval", "heart"], goodFor: ["square"], avoidFor: [],
    dontDoFa: "روی بینی کوتاه، ارتفاع زیاد شیشه می‌تونه روی گونه بشینه.",
    vibeSeenAsFa: "این مدل باعث میشه آرام، باوقار و کلاسیک دیده بشی.",
    description: "کمی عمیق‌تر در ارتفاع برای شکستن صورت‌های کشیده.",
  }),
  mk({
    key: "horn_rimmed", nameFa: "فریم هورن‌ریمد پهن", englishName: "Horn-Rimmed",
    categoryId: "g_classic", categoryLabelFa: "کلاسیک و ویفرر", genderPriority: "unisex",
    materialCategory: "acetate", materialLabelFa: "کائوچویی پهن", rimThicknessMm: "۳.۵ تا ۵ mm",
    keywords: ["هورن ریمد", "کائوچویی پهن", "Horn-Rimmed"], visualWeight: "bold",
    browFit: ["thick", "medium"], solvesGoals: ["break_long_midface", "shorten_lower_third"], conflictsWithGoals: ["lengthen_upper_third"],
    avoidSmallEyes: true, bestFor: ["oval", "oblong", "diamond"], goodFor: ["round"], avoidFor: [],
    dontDoFa: "اگه ریش پر یا چتری پر صاف داری، فریم سبک‌تر بردار.",
    vibeSeenAsFa: "این مدل باعث میشه کاریزماتیک، بافکر و خاص دیده بشی.",
    description: "تمرکز قوی نگاه در مرکز صورت، فوق‌العاده کنار ابروی پرپشت.",
  }),
  mk({
    key: "panto", nameFa: "فریم پانتو کی‌هول", englishName: "Panto Keyhole",
    categoryId: "g_classic", categoryLabelFa: "کلاسیک و ویفرر", genderPriority: "unisex",
    materialCategory: "acetate", materialLabelFa: "کائوچویی متوسط", rimThicknessMm: "۲ تا ۳ mm",
    keywords: ["پانتو", "کی‌هول", "پل کلیدی", "Panto", "Keyhole"], visualWeight: "medium",
    browFit: ["thin", "medium", "thick"], solvesGoals: ["soften_jaw_angles", "break_long_midface", "lengthen_upper_third"], conflictsWithGoals: [],
    bridgeTypeFa: "کی‌هول (Keyhole)", supportsLowBridge: true,
    bestFor: ["oval", "square", "oblong", "heart", "diamond"], goodFor: ["round"], avoidFor: [],
    dontDoFa: "دقت کن پل کی‌هول قشنگ روی تیغه بینی بشینه تا فشار نیاره.",
    vibeSeenAsFa: "این مدل باعث میشه خوش‌سلیقه، صمیمی و باسواد دیده بشی.",
    description: "پل کی‌هول بینی بلندتر را متعادل‌تر نشان می‌دهد و تقریباً با همه ریش‌ها هماهنگ است.",
  }),

  // ===== کتگوری ۳: نیم‌فریم و ابرویی (۴ مدل) =====
  mk({
    key: "browline", nameFa: "کلاب‌مستر کلاسیک (ابرویی)", englishName: "Clubmaster / Browline",
    categoryId: "g_browline", categoryLabelFa: "کلاب‌مستر و ابرویی", genderPriority: "unisex",
    materialCategory: "mixed", materialLabelFa: "ترکیب ابرو کائوچویی و فلز", rimThicknessMm: "۳ تا ۴ mm بالا",
    keywords: ["کلاب‌مستر", "ابرویی", "Browline", "Clubmaster"], visualWeight: "bold",
    browFit: ["medium", "thick"], solvesGoals: ["shorten_lower_third", "add_side_width", "lengthen_upper_third"], conflictsWithGoals: [],
    supportsLowBridge: true, bestFor: ["triangle", "diamond", "oval", "square"], goodFor: ["round"], avoidFor: ["heart"],
    dontDoFa: "اگه پیشانیت خیلی کوتاهه و ابروت پهنه، نسخه فلزی ظریف‌تر بردار.",
    vibeSeenAsFa: "این مدل باعث میشه بافکر، رسمی و قابل‌اعتماد دیده بشی.",
    description: "پهن کردن بصری بالای صورت؛ عالی برای صورت‌های مثلثی و الماسی.",
  }),
  mk({
    key: "club_round", nameFa: "فریم کلاب‌راند", englishName: "Clubround",
    categoryId: "g_browline", categoryLabelFa: "کلاب‌مستر و ابرویی", genderPriority: "unisex",
    materialCategory: "mixed", materialLabelFa: "ترکیب متوسط فلز و کائوچو", rimThicknessMm: "۲.۵ تا ۳.۵ mm بالا",
    keywords: ["کلاب‌راند", "ابرویی گرد", "Clubround"], visualWeight: "medium",
    browFit: ["thin", "medium", "thick"], solvesGoals: ["soften_jaw_angles", "shorten_lower_third"], conflictsWithGoals: [],
    supportsLowBridge: true, bestFor: ["square", "oval", "triangle", "diamond"], goodFor: ["oblong"], avoidFor: [],
    dontDoFa: "از رنگ خیلی متضاد با ابرو پرهیز کن.",
    vibeSeenAsFa: "این مدل باعث میشه گرم، خوش‌برخورد و فرهیخته دیده بشی.",
    description: "خط ابروی قوی + پایین گرد برای نرم کردن فک مربعی.",
  }),
  mk({
    key: "semi_rimless_metal", nameFa: "نیم‌فریم فلزی بالا", englishName: "Semi-Rimless Metal",
    categoryId: "g_browline", categoryLabelFa: "کلاب‌مستر و ابرویی", genderPriority: "male",
    usageCategory: "optical", usageLabelFa: "طبی رسمی",
    materialCategory: "metal", materialLabelFa: "فلزی سبک", rimThicknessMm: "۱.۲ تا ۲ mm",
    keywords: ["نیم فریم فلزی", "مدیریتی", "Semi-Rimless"], visualWeight: "light",
    browFit: ["thin", "medium"], solvesGoals: ["lengthen_upper_third", "shorten_lower_third"], conflictsWithGoals: [],
    supportsLowBridge: true, bestFor: ["oval", "triangle", "round"], goodFor: ["square"], avoidFor: [],
    dontDoFa: "برای شماره منفی خیلی بالا لبه شیشه از پایین دیده میشه.",
    vibeSeenAsFa: "این مدل باعث میشه دقیق، آرام و مدیریتی دیده بشی.",
    description: "بسیار سبک و رسمی با تمرکز ملایم در بالای چشم.",
  }),
  mk({
    key: "double_bridge_browline", nameFa: "ابرویی دوپل", englishName: "Double-Bridge Browline",
    categoryId: "g_browline", categoryLabelFa: "کلاب‌مستر و ابرویی", genderPriority: "male",
    materialCategory: "mixed", materialLabelFa: "ترکیب دوپل فلزی", rimThicknessMm: "۲.۵ تا ۳.۵ mm",
    keywords: ["ابرویی دوپل", "دوپل", "Double Bridge"], visualWeight: "bold",
    browFit: ["medium", "thick"], solvesGoals: ["break_long_midface", "add_side_width"], conflictsWithGoals: ["lengthen_upper_third"],
    supportsLowBridge: true, bestFor: ["oblong", "triangle", "oval"], goodFor: ["diamond"], avoidFor: [],
    dontDoFa: "روی پیشانی کوتاه دوپل فضا رو شلوغ‌تر می‌کنه.",
    vibeSeenAsFa: "این مدل باعث میشه خاص، باسلیقه و مطمئن دیده بشی.",
    description: "هم بالا را پهن و هم کشیدگی وسط صورت را می‌شکند.",
  }),

  // ===== کتگوری ۴: گرد و بیضی (۵ مدل) =====
  mk({
    key: "round_classic", nameFa: "فریم گرد کلاسیک", englishName: "Classic Round",
    categoryId: "g_round", categoryLabelFa: "گرد و بیضی", genderPriority: "unisex",
    materialCategory: "metal", materialLabelFa: "فلزی یا کائوچویی ظریف", rimThicknessMm: "۱.۵ تا ۲.۵ mm",
    keywords: ["گرد", "لنون", "سیم‌فلزی", "Round"], visualWeight: "light",
    browFit: ["thin", "medium", "thick"], solvesGoals: ["soften_jaw_angles", "break_long_midface"], conflictsWithGoals: ["define_jaw_angles"],
    supportsLowBridge: true, bestFor: ["square", "oblong", "diamond", "heart"], goodFor: ["oval"], avoidFor: ["round"],
    dontDoFa: "روی صورت گرد این فریم گردی گونه رو بیشتر نشون میده.",
    vibeSeenAsFa: "این مدل باعث میشه صمیمی، خلاق و راحت دیده بشی.",
    description: "بهترین انتخاب برای نرم کردن زوایای تیز فک مربعی.",
  }),
  mk({
    key: "oversized_round", nameFa: "فریم گرد بزرگ", englishName: "Oversized Round",
    categoryId: "g_round", categoryLabelFa: "گرد و بیضی", genderPriority: "female",
    materialCategory: "acetate", materialLabelFa: "کائوچویی نرم یا فلز ظریف", rimThicknessMm: "۲ تا ۳.۵ mm",
    keywords: ["گرد بزرگ", "فشن گرد", "Oversized Round"], visualWeight: "medium",
    browFit: ["medium", "thick"], solvesGoals: ["break_long_midface", "soften_jaw_angles"], conflictsWithGoals: ["define_jaw_angles"],
    avoidSmallEyes: true, avoidHighRx: true, bestFor: ["oblong", "square", "oval"], goodFor: [], avoidFor: ["round"],
    dontDoFa: "روی صورت گرد یا شماره عینک بالا نخر.",
    vibeSeenAsFa: "این مدل باعث میشه هنری، آزاد و خوش‌انرژی دیده بشی.",
    description: "پرکردن ارتفاع صورت کشیده با خطوط کاملاً نرم.",
  }),
  mk({
    key: "micro_round", nameFa: "فریم گرد ظریف (میکرو)", englishName: "Micro Round",
    categoryId: "g_round", categoryLabelFa: "گرد و بیضی", genderPriority: "unisex",
    materialCategory: "metal", materialLabelFa: "فلزی خیلی ظریف", rimThicknessMm: "۱ تا ۱.۸ mm",
    keywords: ["گرد ریز", "ظریف", "میکرو", "Micro Round"], visualWeight: "light",
    browFit: ["thin", "medium"], solvesGoals: ["soften_jaw_angles"], conflictsWithGoals: ["break_long_midface"],
    avoidLargeEyes: true, supportsLowBridge: true, bestFor: ["oval", "square"], goodFor: ["heart"], avoidFor: ["oblong", "round"],
    dontDoFa: "روی چشم‌های درشت یا چهره پهن کوچیک و تنگ دیده میشه.",
    vibeSeenAsFa: "این مدل باعث میشه متین، دقیق و متفاوت دیده بشی.",
    description: "عالی برای صورت‌های کوچک و ظریف با استخوان‌بندی نرم.",
  }),
  mk({
    key: "oval_slim", nameFa: "فریم بیضی باریک فلزی", englishName: "Slim Metal Oval",
    categoryId: "g_round", categoryLabelFa: "گرد و بیضی", genderPriority: "female",
    materialCategory: "metal", materialLabelFa: "فلزی ظریف", rimThicknessMm: "۱ تا ۱.۸ mm",
    keywords: ["بیضی", "بیضی فلزی", "Oval Slim"], visualWeight: "light",
    browFit: ["thin", "medium"], solvesGoals: ["soften_jaw_angles", "lengthen_upper_third"], conflictsWithGoals: ["define_jaw_angles"],
    supportsLowBridge: true, bestFor: ["square", "diamond", "heart"], goodFor: ["oval"], avoidFor: ["round"],
    dontDoFa: "روی صورت گرد تعادل زاویه‌دار نمی‌سازه.",
    vibeSeenAsFa: "این مدل باعث میشه آرام، ظریف و شیک دیده بشی.",
    description: "بدون شلوغی و سبک؛ نرم‌کننده بسیار لطیف تیزی فک و گونه.",
  }),
  mk({
    key: "oval_acetate", nameFa: "بیضی کلاسیک کائوچویی", englishName: "Classic Acetate Oval",
    categoryId: "g_round", categoryLabelFa: "گرد و بیضی", genderPriority: "unisex",
    materialCategory: "acetate", materialLabelFa: "کائوچویی متوسط", rimThicknessMm: "۲ تا ۳ mm",
    keywords: ["بیضی کائوچویی", "بیضی کلاسیک"], visualWeight: "medium",
    browFit: ["medium", "thick"], solvesGoals: ["soften_jaw_angles", "add_side_width"], conflictsWithGoals: ["define_jaw_angles"],
    bestFor: ["square", "oblong", "diamond"], goodFor: ["oval"], avoidFor: ["round"],
    dontDoFa: "روی چشم‌های خیلی ریز رنگ خیلی تیره نزن.",
    vibeSeenAsFa: "این مدل باعث میشه مهربان، باوقار و مرتب دیده بشی.",
    description: "تعادل دلنشین بین ساختار استیت و انحنای نرم.",
  }),

  // ===== کتگوری ۵: بالاکشیده، هندسی و بدون دور (۵ مدل) =====
  mk({
    key: "cat_eye", nameFa: "فریم گربه‌ای کلاسیک", englishName: "Classic Cat-Eye",
    categoryId: "g_cateye_rimless", categoryLabelFa: "گربه‌ای و گریف", genderPriority: "female",
    materialCategory: "acetate", materialLabelFa: "کائوچویی متوسط", rimThicknessMm: "۲.۵ تا ۴ mm",
    keywords: ["گربه‌ای", "کت آی", "Cat-Eye"], visualWeight: "bold",
    browFit: ["medium", "thick"], solvesGoals: ["add_side_width", "shorten_lower_third", "define_jaw_angles"], conflictsWithGoals: [],
    bestFor: ["diamond", "triangle", "round", "oval"], goodFor: ["square"], avoidFor: ["heart"],
    dontDoFa: "اگر هم‌زمان چتری پر صاف داری، گربه‌ای ملایم‌تر یا فلزی بردار.",
    vibeSeenAsFa: "این مدل باعث میشه پرانرژی، شیک‌پوش و بااعتمادبه‌نفس دیده بشی.",
    description: "لیفت چشم‌ها به سمت بالا و شکستن پهنای گونه یا فک.",
  }),
  mk({
    key: "soft_cat_eye", nameFa: "گربه‌ای ملایم (روزمره)", englishName: "Soft Cat-Eye",
    categoryId: "g_cateye_rimless", categoryLabelFa: "گربه‌ای و گریف", genderPriority: "female",
    materialCategory: "mixed", materialLabelFa: "فلز یا استیت سبک", rimThicknessMm: "۱.۸ تا ۲.۸ mm",
    keywords: ["گربه‌ای ملایم", "اداری زنانه", "Soft Cat-Eye"], visualWeight: "light",
    browFit: ["thin", "medium"], solvesGoals: ["shorten_lower_third", "add_side_width"], conflictsWithGoals: [],
    supportsLowBridge: true, bestFor: ["oval", "round", "diamond", "triangle"], goodFor: ["square", "heart"], avoidFor: [],
    dontDoFa: "زاویه گوشه بالایی رو خیلی بیرون‌تر از شقیقه نبر.",
    vibeSeenAsFa: "این مدل باعث میشه آراسته، خوش‌سلیقه و مصمم دیده بشی.",
    description: "انتخاب بسیار شیک و کاربردی برای محیط کار و استفاده روزمره.",
  }),
  mk({
    key: "butterfly", nameFa: "فریم پروانه‌ای", englishName: "Butterfly Frame",
    categoryId: "g_cateye_rimless", categoryLabelFa: "گربه‌ای و گریف", genderPriority: "female",
    usageCategory: "sun", usageLabelFa: "آفتابی و طبی بزرگ",
    materialCategory: "acetate", materialLabelFa: "کائوچویی متوسط تا پهن", rimThicknessMm: "۲.۵ تا ۴ mm",
    keywords: ["پروانه‌ای", "بترفلای", "Butterfly"], visualWeight: "bold",
    browFit: ["medium", "thick"], solvesGoals: ["break_long_midface", "add_side_width", "shorten_lower_third"], conflictsWithGoals: [],
    avoidSmallEyes: true, avoidHighRx: true, bestFor: ["oblong", "triangle", "diamond", "oval"], goodFor: ["square"], avoidFor: [],
    dontDoFa: "روی صورت‌های خیلی کوچک و ظریف سنگین دیده میشه.",
    vibeSeenAsFa: "این مدل باعث میشه درخشان، باپرستیژ و بااعتمادبه‌نفس دیده بشی.",
    description: "پرکردن بالا و شکستن کشیدگی صورت‌های بلند.",
  }),
  mk({
    key: "geometric_hex", nameFa: "هندسی / شش‌ضلعی", englishName: "Geometric Hexagonal",
    categoryId: "g_cateye_rimless", categoryLabelFa: "گربه‌ای و گریف", genderPriority: "unisex",
    materialCategory: "metal", materialLabelFa: "فلزی ظریف", rimThicknessMm: "۱.۲ تا ۲ mm",
    keywords: ["شش‌ضلعی", "هشت‌ضلعی", "هندسی", "Geometric"], visualWeight: "light",
    browFit: ["thin", "medium"], solvesGoals: ["define_jaw_angles", "soften_jaw_angles"], conflictsWithGoals: [],
    supportsLowBridge: true, bestFor: ["oval", "round", "heart"], goodFor: ["diamond", "square"], avoidFor: [],
    dontDoFa: "روی ابروی خیلی پهن فریم رنگ‌دار یا ضخیم‌تر بهتر دیده میشه.",
    vibeSeenAsFa: "این مدل باعث میشه به‌روز، خلاق و دقیق دیده بشی.",
    description: "ساختار ظریف‌تر از مستطیل خشک؛ بسیار سبک و امروزی.",
  }),
  mk({
    key: "rimless", nameFa: "بدون دور / گریف", englishName: "Rimless",
    categoryId: "g_cateye_rimless", categoryLabelFa: "گربه‌ای و گریف", genderPriority: "unisex",
    usageCategory: "optical", usageLabelFa: "طبی بسیار سبک",
    materialCategory: "rimless", materialLabelFa: "بدون فریم (فقط دسته)", rimThicknessMm: "۰ تا ۱ mm",
    keywords: ["بدون فریم", "گریف", "نامرئی", "Rimless"], visualWeight: "light",
    browFit: ["thin", "medium", "thick"], solvesGoals: ["lengthen_upper_third"], conflictsWithGoals: ["break_long_midface"],
    avoidHighRx: true, supportsLowBridge: true, bestFor: ["oval", "heart", "diamond", "square"], goodFor: ["round"], avoidFor: ["oblong"],
    dontDoFa: "برای شماره عینک بالا مناسب نیست چون ضخامت شیشه کامل مشخص میشه.",
    vibeSeenAsFa: "این مدل باعث میشه آرام، حرفه‌ای و بی‌تکلف دیده بشی.",
    description: "کمترین شلوغی؛ عالی برای پیشانی و میانه کوتاه و کنار ریش پر.",
  }),

  // ===== کتگوری ۶: خلبانی و دوپل (۳ مدل) =====
  mk({
    key: "aviator", nameFa: "خلبانی اشکی (Aviator)", englishName: "Classic Aviator",
    categoryId: "g_aviator", categoryLabelFa: "خلبانی و دوپل", genderPriority: "unisex",
    usageCategory: "sun", usageLabelFa: "آفتابی و طبی",
    materialCategory: "metal", materialLabelFa: "فلزی ظریف دوپل", rimThicknessMm: "۱.۲ تا ۲ mm",
    keywords: ["خلبانی", "اشکی", "دوپل", "Aviator"], visualWeight: "medium",
    browFit: ["thin", "medium", "thick"], solvesGoals: ["shorten_upper_third", "soften_jaw_angles", "break_long_midface"], conflictsWithGoals: ["lengthen_lower_third"],
    avoidHighRx: true, supportsLowBridge: true, bestFor: ["square", "heart", "oval", "oblong"], goodFor: ["diamond"], avoidFor: ["round"],
    dontDoFa: "روی صورت گرد یا چانه خیلی کوچک افتادگی پایین لنز تعادل رو کم می‌کنه.",
    vibeSeenAsFa: "این مدل باعث میشه آزاد، بااعتمادبه‌نفس و جذاب دیده بشی.",
    description: "افتادگی نرم پایین لنز برای تعادل پیشانی بلند یا فک قوی.",
  }),
  mk({
    key: "navigator", nameFa: "ناویگیتور (خلبانی مربعی)", englishName: "Navigator",
    categoryId: "g_aviator", categoryLabelFa: "خلبانی و دوپل", genderPriority: "male",
    materialCategory: "metal", materialLabelFa: "فلزی یا استیت دوپل", rimThicknessMm: "۱.۵ تا ۲.۵ mm",
    keywords: ["ناویگیتور", "خلبانی مربعی", "Navigator"], visualWeight: "medium",
    browFit: ["medium", "thick"], solvesGoals: ["define_jaw_angles", "break_long_midface"], conflictsWithGoals: [],
    supportsLowBridge: true, bestFor: ["round", "oval", "oblong"], goodFor: ["heart"], avoidFor: ["square"],
    dontDoFa: "روی فک خیلی مربعی خطوط صاف تکراری میشن.",
    vibeSeenAsFa: "این مدل باعث میشه مقتدر، خوش‌تیپ و شهری دیده بشی.",
    description: "ترکیب خط دوپل + زاویه ملایم برای صورت‌های گرد و کشیده.",
  }),
  mk({
    key: "caravan", nameFa: "کاراوان (خلبانی مستطیلی)", englishName: "Caravan",
    categoryId: "g_aviator", categoryLabelFa: "خلبانی و دوپل", genderPriority: "male",
    materialCategory: "metal", materialLabelFa: "فلزی باریک دوپل", rimThicknessMm: "۱.۲ تا ۲ mm",
    keywords: ["کاراوان", "خلبانی مستطیلی", "Caravan"], visualWeight: "light",
    browFit: ["thin", "medium"], solvesGoals: ["break_long_midface", "define_jaw_angles"], conflictsWithGoals: [],
    supportsLowBridge: true, bestFor: ["oval", "round", "oblong"], goodFor: ["diamond"], avoidFor: [],
    dontDoFa: "روی چهره خیلی پهن ممکنه جمع به نظر بیاد.",
    vibeSeenAsFa: "این مدل باعث میشه ساده، دقیق و کلاسیک دیده بشی.",
    description: "ارتفاع متعادل روی صورت‌های کشیده و کوچک با ظاهری کلاسیک.",
  }),
];

export const WOMEN_ACCENT_GUIDE: Record<
  FaceShapeId,
  { browFa: string; earringsFa: string; necklineFa: string; tipFa: string }
> = {
  round: { browFa: "قوس کمی بلند و زاویه‌دار", earringsFa: "آویزی بلند، اشکی یا خطی", necklineFa: "یقه V (هفتی) + گردنبند آویزدار", tipFa: "این ترکیب صورتت رو کشیده‌تر و خوش‌فرم‌تر نشون میده." },
  square: { browFa: "قوس نرم و طبیعی", earringsFa: "حلقه‌ای گرد یا اشکی نرم", necklineFa: "یقه گرد باز، قایقی یا دراپه", tipFa: "انحناهای نرم تیزی خط فک رو متعادل و لطیف می‌کنن." },
  oblong: { browFa: "ابروی تقریباً صاف و کمی پر", earringsFa: "میخی یا حلقه‌ای کوچک تا متوسط", necklineFa: "یقه قایقی، اسکی یا چوکر", tipFa: "خطوط افقی طول عمودی صورتت رو می‌شکنن." },
  heart: { browFa: "قوس ملایم بدون دم خیلی دراز", earringsFa: "اشکی یا لوستری با پایین پهن‌تر", necklineFa: "یقه V ملایم یا گرد باز", tipFa: "حجم پایین گوشواره چانه و پیشانی رو متوازن می‌کنه." },
  diamond: { browFa: "قوس نرم با منحنی طبیعی", earringsFa: "میخی یا حلقه‌های کوچک", necklineFa: "یقه قلبی یا دکلته ملایم", tipFa: "توجه رو به چشم‌ها و شانه می‌بره بدون پهن کردن گونه." },
  triangle: { browFa: "دم ابرو کمی کشیده‌تر برای عرض بالا", earringsFa: "میخی نگینی یا بالاکشیده کوچک", necklineFa: "یقه قایقی یا آف‌شولدر", tipFa: "عرض بالای صورت و شانه رو با فک هم‌تراز می‌کنه." },
  oval: { browFa: "قوس کلاسیک طبیعی", earringsFa: "تقریباً همه‌مدل بسته به موقعیت", necklineFa: "یقه باز کلاسیک یا گرد", tipFa: "تقارن طبیعیت دستت رو برای انتخاب باز می‌ذاره." },
};

export function getFrameMatchScore(item: GlassesStyleCatalogItem, shape: FaceShapeId): number {
  if (item.bestFor.includes(shape)) {
    const idx = item.bestFor.indexOf(shape);
    return Math.max(88, 96 - idx * 2);
  }
  if (item.goodFor.includes(shape)) {
    const idx = item.goodFor.indexOf(shape);
    return Math.max(76, 84 - idx * 3);
  }
  if (item.avoidFor.includes(shape)) {
    return 46;
  }
  return 68;
}

export function getFramesForFaceShape(
  shape: FaceShapeId,
  preference: "male" | "female" | "neutral" = "neutral"
): {
  recommended: GlassesStyleCatalogItem[];
  avoid: GlassesStyleCatalogItem[];
} {
  const prefRank = (f: GlassesStyleCatalogItem) => {
    if (preference === "female") return f.genderPriority === "female" ? 0 : f.genderPriority === "unisex" ? 1 : 2;
    if (preference === "male") return f.genderPriority === "male" ? 0 : f.genderPriority === "unisex" ? 1 : 2;
    return 0;
  };
  const best = GLASSES_STYLES.filter((f) => f.bestFor.includes(shape)).sort((a, b) => prefRank(a) - prefRank(b));
  const good = GLASSES_STYLES.filter((f) => !f.bestFor.includes(shape) && f.goodFor.includes(shape)).sort((a, b) => prefRank(a) - prefRank(b));
  const avoid = GLASSES_STYLES.filter((f) => f.avoidFor.includes(shape));
  return {
    recommended: [...best, ...good],
    avoid,
  };
}

export type GlassesFrameCatalogItem = GlassesStyleCatalogItem;
export const GLASSES_FRAMES = GLASSES_STYLES;
