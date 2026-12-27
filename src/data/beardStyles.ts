import {
  BalanceGoal,
  BeardPatternType,
  BeardStyleKey,
  FaceShapeId,
  VisualWeight,
} from "../types/face";

export type BeardLengthCategory = "clean" | "short" | "medium" | "long";
export type BeardDensityNeeded = "low" | "medium" | "high";
export type BeardCategoryId =
  | "b_clean"
  | "b_short_urban"
  | "b_full_long"
  | "b_chin_focus"
  | "b_linear"
  | "b_mustache";

export interface BeardCategoryMeta {
  id: BeardCategoryId;
  labelFa: string;
  shortLabelFa: string;
  rangeFa: string;
  keywords: string[];
}

export const BEARD_CATEGORIES: BeardCategoryMeta[] = [
  { id: "b_clean", labelFa: "تمیز و خیلی کوتاه", shortLabelFa: "تمیز و ته‌ریش", rangeFa: "۰ تا ۷ mm", keywords: ["شش‌تیغ", "ته‌ریش", "سایه‌ریش", "Stubble"] },
  { id: "b_short_urban", labelFa: "کوتاه و خط‌دار شهری", shortLabelFa: "کوتاه خط‌دار", rangeFa: "۵ تا ۱۴ mm", keywords: ["باکس", "باکس‌فید", "آنکادر", "اداری", "Short Boxed"] },
  { id: "b_full_long", labelFa: "پرپشت و بلندکننده چانه", shortLabelFa: "پرپشت و بلند", rangeFa: "۱۲ تا ۳۰ mm", keywords: ["فول بیرد", "داک‌تیل", "هالیوودی", "وردی", "گاریبالدی"] },
  { id: "b_chin_focus", labelFa: "متمرکز روی چانه و دور دهان", shortLabelFa: "بزی و دور دهان", rangeFa: "۶ تا ۱۸ mm", keywords: ["بزی", "پروفسوری", "ون‌دایک", "بالبو", "لنگری"] },
  { id: "b_linear", labelFa: "خطی و جانبی", shortLabelFa: "خطی و جانبی", rangeFa: "۳ تا ۱۲ mm", keywords: ["چن‌استرپ", "پرده چانه", "سایدبرن"] },
  { id: "b_mustache", labelFa: "سبیل تخصصی + برداستاش", shortLabelFa: "سبیل و برداستاش", rangeFa: "۲ تا ۱۰ mm", keywords: ["سبیل", "برداستاش", "شورون", "هندل‌بار", "مدادی"] },
];

export interface BeardStyleCatalogItem {
  key: BeardStyleKey;
  nameFa: string;
  englishName: string;
  categoryId: BeardCategoryId;
  categoryLabelFa: string;
  lengthCategory: BeardLengthCategory;
  lengthLabelFa: string;
  densityNeeded: BeardDensityNeeded;
  densityLabelFa: string;
  maintenanceLevel: string;
  maintenanceScore: 1 | 2 | 3;
  growthTimeFa: string;
  styleVibeFa: string;
  vibeSeenAsFa: string;
  keywords: string[];
  visualWeight: VisualWeight;
  solvesGoals: BalanceGoal[];
  conflictsWithGoals: BalanceGoal[];
  allowedPatterns?: BeardPatternType[];
  bestFor: FaceShapeId[];
  goodFor: FaceShapeId[];
  avoidFor: FaceShapeId[];
  cheeksMm: string;
  chinMm: string;
  mustacheRule: string;
  cheekLineRule: string;
  neckLineRule: string;
  toolsFa: string;
  dontDoFa: string;
  description: string;
  shapeBenefit: Partial<Record<FaceShapeId, string>>;
  avoidReason?: Partial<Record<FaceShapeId, string>>;
}

const NECK_STD = "دو انگشت درست بالای سیب آدم؛ خط گردن رو نه روی استخوان فک بنداز نه پایین روی گلو.";

const makeItem = (
  x: Omit<BeardStyleCatalogItem, "toolsFa" | "cheekLineRule" | "neckLineRule" | "mustacheRule" | "shapeBenefit" | "avoidReason" | "styleVibeFa"> &
    Partial<Pick<BeardStyleCatalogItem, "toolsFa" | "cheekLineRule" | "neckLineRule" | "mustacheRule" | "shapeBenefit" | "avoidReason" | "styleVibeFa">>
): BeardStyleCatalogItem => ({
  styleVibeFa: x.vibeSeenAsFa.replace(/^این مدل باعث میشه\s*/, "").replace(/\s*دیده بشی\.?$/, ""),
  cheekLineRule: "خط گونه طبیعی و تمیز؛ پایین‌تر از استخوان گونه برای صورت گرد.",
  neckLineRule: NECK_STD,
  mustacheRule: "مرتب روی خط لب بالا؛ روی لب نیفته.",
  toolsFa: "ماشین اصلاح شانه‌دار، تیغ یا خط‌زن دقیق و روغن ریش سبک.",
  shapeBenefit: {},
  ...x,
});

export const BEARD_STYLES: BeardStyleCatalogItem[] = [
  // ===== کتگوری ۱: تمیز و خیلی کوتاه (۵ مدل) =====
  makeItem({
    key: "clean_shaven", nameFa: "تراشیده کامل (شش‌تیغ)", englishName: "Clean Shaven",
    categoryId: "b_clean", categoryLabelFa: "تمیز و ته‌ریش", lengthCategory: "clean", lengthLabelFa: "۰ میلی‌متر",
    densityNeeded: "low", densityLabelFa: "همه تراکم‌ها", maintenanceLevel: "روزانه", maintenanceScore: 2, growthTimeFa: "فوری",
    keywords: ["شش‌تیغ", "صورت تمیز", "Clean Shaven"], visualWeight: "light",
    solvesGoals: ["shorten_lower_third"], conflictsWithGoals: ["lengthen_lower_third"],
    bestFor: ["oval", "square", "heart"], goodFor: ["diamond", "oblong"], avoidFor: ["round", "triangle"],
    cheeksMm: "0 mm", chinMm: "0 mm", dontDoFa: "اگر چانه‌ت کوتاه یا گرده، بدون سایه فک ممکنه پایین صورت کوچیک‌تر به چشم بیاد.",
    vibeSeenAsFa: "این مدل باعث میشه تمیزتر، جوان‌تر و خیلی رسمی دیده بشی.",
    description: "نمایش خالص ساختار استخوان فک بدون اضافه کردن هیچ طول اضافه‌ای به چانه.",
  }),
  makeItem({
    key: "shadow_stubble", nameFa: "سایه‌ریش ۱–۲ روزه", englishName: "5 o'clock Shadow",
    categoryId: "b_clean", categoryLabelFa: "تمیز و ته‌ریش", lengthCategory: "clean", lengthLabelFa: "۱ تا ۲ میلی‌متر",
    densityNeeded: "low", densityLabelFa: "کم تا متوسط", maintenanceLevel: "هر ۲ روز", maintenanceScore: 1, growthTimeFa: "۲ تا ۴ روز",
    keywords: ["ته‌ریش سایه‌ای", "سایه‌ریش", "5 o'clock shadow"], visualWeight: "light",
    solvesGoals: ["shorten_lower_third"], conflictsWithGoals: [],
    bestFor: ["oval", "square", "oblong", "heart"], goodFor: ["diamond", "round"], avoidFor: [],
    cheeksMm: "1–2 mm", chinMm: "1–2 mm", dontDoFa: "روی صورت گرد توقع زاویه‌سازی زیاد نداشته باش.",
    vibeSeenAsFa: "این مدل باعث میشه آراسته، راحت و مرتب بدون زحمت دیده بشی.",
    description: "سایه بسیار ظریف و مرتب بدون تغییر دادن اندازه چانه.",
  }),
  makeItem({
    key: "light_stubble", nameFa: "ته‌ریش سبک ۲–۳ روزه", englishName: "Light Stubble",
    categoryId: "b_clean", categoryLabelFa: "تمیز و ته‌ریش", lengthCategory: "clean", lengthLabelFa: "۲ تا ۴ میلی‌متر",
    densityNeeded: "low", densityLabelFa: "همه تراکم‌ها", maintenanceLevel: "هر ۳ روز", maintenanceScore: 1, growthTimeFa: "۵ تا ۸ روز",
    keywords: ["ته‌ریش کوتاه", "ته‌ریش سبک", "Light Stubble"], visualWeight: "light",
    solvesGoals: ["define_jaw_angles", "soften_jaw_angles"], conflictsWithGoals: [],
    bestFor: ["oval", "square", "oblong", "diamond", "heart"], goodFor: ["round", "triangle"], avoidFor: [],
    cheeksMm: "2–3 mm", chinMm: "3–4 mm", dontDoFa: "خط گردن رو نامرتب رها نکن تا ظاهر شلخته نگیره.",
    vibeSeenAsFa: "این مدل باعث میشه جذاب، خوش‌تیپ و بی‌تکلف دیده بشی.",
    description: "به فک تعریف ملایم می‌دهد بدون اینکه چانه را سنگین کند.",
  }),
  makeItem({
    key: "medium_stubble", nameFa: "ته‌ریش متوسط ۴–۵ روزه", englishName: "Medium Stubble",
    categoryId: "b_clean", categoryLabelFa: "تمیز و ته‌ریش", lengthCategory: "short", lengthLabelFa: "۳ تا ۵ میلی‌متر",
    densityNeeded: "medium", densityLabelFa: "متوسط", maintenanceLevel: "هر ۴ روز", maintenanceScore: 1, growthTimeFa: "۹ تا ۱۲ روز",
    keywords: ["ته‌ریش معمولی", "ته‌ریش متوسط", "Medium Stubble"], visualWeight: "light",
    solvesGoals: ["define_jaw_angles", "lengthen_lower_third"], conflictsWithGoals: [],
    bestFor: ["oval", "round", "square", "diamond"], goodFor: ["heart", "triangle", "oblong"], avoidFor: [],
    cheeksMm: "3–4 mm", chinMm: "4–5 mm", dontDoFa: "خط گونه رو خیلی بالا نگیر تا صورت تمیز بمونه.",
    vibeSeenAsFa: "این مدل باعث میشه پرحضور، مرتب و مطمئن دیده بشی.",
    description: "خط فک را پررنگ‌تر می‌کند بدون اینکه پایین صورت کشیده شود.",
  }),
  makeItem({
    key: "heavy_stubble", nameFa: "ته‌ریش پر و یکدست", englishName: "Heavy Stubble",
    categoryId: "b_clean", categoryLabelFa: "تمیز و ته‌ریش", lengthCategory: "short", lengthLabelFa: "۴ تا ۷ میلی‌متر",
    densityNeeded: "medium", densityLabelFa: "متوسط تا پر", maintenanceLevel: "هر ۴–۵ روز", maintenanceScore: 1, growthTimeFa: "۱۲ تا ۱۷ روز",
    keywords: ["ته‌ریش پر", "ریش ۵ میلی‌متری", "Heavy Stubble"], visualWeight: "medium",
    solvesGoals: ["define_jaw_angles", "lengthen_lower_third"], conflictsWithGoals: ["shorten_lower_third"],
    allowedPatterns: ["full_even"],
    bestFor: ["oval", "round", "heart", "diamond"], goodFor: ["square", "triangle"], avoidFor: [],
    cheeksMm: "4–5 mm", chinMm: "5–7 mm", dontDoFa: "اگه گونه‌ت خالیه به جاش بالبو یا پروفسوری بزن.",
    vibeSeenAsFa: "این مدل باعث میشه مردانه‌تر، حرفه‌ای و بااعتمادبه‌نفس دیده بشی.",
    description: "چانه و فک کم‌حجم را بدون شلوغی پرتر و متعادل‌تر نشان می‌دهد.",
  }),

  // ===== کتگوری ۲: کوتاه و خط‌دار شهری (۵ مدل) =====
  makeItem({
    key: "short_boxed", nameFa: "ریش کوتاه خط‌دار", englishName: "Short Boxed Beard",
    categoryId: "b_short_urban", categoryLabelFa: "کوتاه خط‌دار", lengthCategory: "short", lengthLabelFa: "۸ تا ۱۲ میلی‌متر",
    densityNeeded: "high", densityLabelFa: "یکدست و پر", maintenanceLevel: "هفتگی", maintenanceScore: 2, growthTimeFa: "۳ تا ۴ هفته",
    keywords: ["باکس کوتاه", "ریش خط‌دار", "Short Boxed"], visualWeight: "medium",
    solvesGoals: ["define_jaw_angles", "lengthen_lower_third"], conflictsWithGoals: ["shorten_lower_third"],
    allowedPatterns: ["full_even"],
    bestFor: ["oval", "round", "heart", "square"], goodFor: ["diamond", "triangle"], avoidFor: ["oblong"],
    cheeksMm: "4–6 mm", chinMm: "8–12 mm", dontDoFa: "روی گونه کم‌پشت خط باکس واضح ننداز؛ به جاش مدل‌های دور دهان بزن.",
    vibeSeenAsFa: "این مدل باعث میشه رسمی، مدیرانه و قابل‌اعتماد دیده بشی.",
    description: "طول ملایم روی چانه و خط‌زنی تمیز برای ظاهری بسیار منظم و کاری.",
  }),
  makeItem({
    key: "fade_boxed", nameFa: "ریش باکس‌فید", englishName: "Faded Boxed Beard",
    categoryId: "b_short_urban", categoryLabelFa: "کوتاه خط‌دار", lengthCategory: "short", lengthLabelFa: "۱۰ تا ۱۴ میلی‌متر",
    densityNeeded: "high", densityLabelFa: "یکدست و پر", maintenanceLevel: "هفتگی", maintenanceScore: 2, growthTimeFa: "۳ تا ۵ هفته",
    keywords: ["ریش فید", "باکس‌فید", "سایه بغل ریش", "Beard Fade"], visualWeight: "bold",
    solvesGoals: ["define_jaw_angles", "lengthen_lower_third", "shorten_upper_third"], conflictsWithGoals: ["shorten_lower_third"],
    allowedPatterns: ["full_even"],
    bestFor: ["round", "oval", "heart", "square"], goodFor: ["diamond"], avoidFor: ["oblong"],
    cheeksMm: "فید 1→6 mm", chinMm: "10–14 mm", dontDoFa: "اگر عینک پهن و ضخیم می‌زنی فریم رو یه پله سبک‌تر بردار تا صورتت شلوغ نشه.",
    vibeSeenAsFa: "این مدل باعث میشه به‌روز، خوش‌سلیقه و شیک‌پوش دیده بشی.",
    description: "باریک کردن هوشمندانه گونه با فید و آوردن تمرکز روی چانه.",
  }),
  makeItem({
    key: "low_cheek_boxed", nameFa: "ریش خط‌گونه پایین", englishName: "Low Cheek Boxed",
    categoryId: "b_short_urban", categoryLabelFa: "کوتاه خط‌دار", lengthCategory: "short", lengthLabelFa: "۹ تا ۱۲ میلی‌متر",
    densityNeeded: "medium", densityLabelFa: "متوسط تا پر", maintenanceLevel: "هفتگی", maintenanceScore: 2, growthTimeFa: "۳ تا ۴ هفته",
    keywords: ["خط پایین گونه", "آنکادر پایین", "Low Cheek"], visualWeight: "medium",
    solvesGoals: ["define_jaw_angles", "lengthen_lower_third"], conflictsWithGoals: [],
    allowedPatterns: ["full_even", "patchy_cheeks"],
    bestFor: ["round", "oval"], goodFor: ["square", "heart"], avoidFor: ["oblong"],
    cheeksMm: "4–6 mm", chinMm: "9–12 mm", dontDoFa: "خط گونه رو بیش‌ازحد پایین و نزدیک خط فک نبر که شبیه چن‌استرپ بشه.",
    vibeSeenAsFa: "این مدل باعث میشه چالاک‌تر، مرتب و خوش‌فرم دیده بشی.",
    description: "عالی برای صورت گرد و گونه‌های پر تا بخش میانی صورت بازتر دیده شود.",
  }),
  makeItem({
    key: "tapered_short", nameFa: "ریش کوتاه تیپر", englishName: "Tapered Short Beard",
    categoryId: "b_short_urban", categoryLabelFa: "کوتاه خط‌دار", lengthCategory: "short", lengthLabelFa: "۹ تا ۱۳ میلی‌متر",
    densityNeeded: "medium", densityLabelFa: "متوسط تا پر", maintenanceLevel: "هر ۵ روز", maintenanceScore: 2, growthTimeFa: "۳ تا ۴ هفته",
    keywords: ["ریش مخروطی", "ریش تیپر", "Tapered Short"], visualWeight: "medium",
    solvesGoals: ["soften_jaw_angles", "lengthen_lower_third"], conflictsWithGoals: [],
    allowedPatterns: ["full_even"],
    bestFor: ["square", "oval", "heart", "diamond"], goodFor: ["round"], avoidFor: [],
    cheeksMm: "5–7 mm", chinMm: "9–13 mm", dontDoFa: "گوشه‌های فک رو خیلی تیز نگیر تا نرمی مدل حفظ بشه.",
    vibeSeenAsFa: "این مدل باعث میشه خوش‌برخورد، آراسته و متعادل دیده بشی.",
    description: "پایین صورت را نرم و بدون زاویه خشن پر می‌کند.",
  }),
  makeItem({
    key: "corporate_short", nameFa: "ریش کوتاه اداری", englishName: "Corporate Short Beard",
    categoryId: "b_short_urban", categoryLabelFa: "کوتاه خط‌دار", lengthCategory: "short", lengthLabelFa: "۸ تا ۱۰ میلی‌متر",
    densityNeeded: "medium", densityLabelFa: "متوسط تا پر", maintenanceLevel: "هفتگی", maintenanceScore: 1, growthTimeFa: "۳ هفته",
    keywords: ["ریش اداری", "ریش یکدست", "Corporate Short"], visualWeight: "light",
    solvesGoals: ["soften_jaw_angles", "define_jaw_angles"], conflictsWithGoals: [],
    allowedPatterns: ["full_even"],
    bestFor: ["oval", "square", "oblong", "diamond"], goodFor: ["round", "heart"], avoidFor: [],
    cheeksMm: "6–8 mm", chinMm: "8–10 mm", dontDoFa: "موی گونه رو بلندتر از چانه نذار تا صورت پهن نشه.",
    vibeSeenAsFa: "این مدل باعث میشه جدی، حرفه‌ای و قابل‌اعتماد دیده بشی.",
    description: "تعادل کامل و بدون جلب توجه اضافی برای محیط‌های رسمی.",
  }),

  // ===== کتگوری ۳: پرپشت و بلندکننده چانه (۷ مدل) =====
  makeItem({
    key: "corporate_full", nameFa: "ریش کامل مرتب", englishName: "Corporate Full Beard",
    categoryId: "b_full_long", categoryLabelFa: "پرپشت و بلند", lengthCategory: "medium", lengthLabelFa: "۱۲ تا ۱۶ میلی‌متر",
    densityNeeded: "high", densityLabelFa: "پر و یکدست", maintenanceLevel: "متوسط", maintenanceScore: 2, growthTimeFa: "۴ تا ۶ هفته",
    keywords: ["فول بیرد", "ریش کامل", "Corporate Full"], visualWeight: "bold",
    solvesGoals: ["lengthen_lower_third", "shorten_upper_third", "soften_jaw_angles"], conflictsWithGoals: ["shorten_lower_third"],
    allowedPatterns: ["full_even"],
    bestFor: ["oval", "heart", "diamond", "round"], goodFor: ["square"], avoidFor: ["oblong"],
    cheeksMm: "8–10 mm", chinMm: "12–16 mm", dontDoFa: "روی صورت کشیده یا گونه کم‌پشت انتخاب نکن.",
    vibeSeenAsFa: "این مدل باعث میشه باوقار، بالغ‌تر و قابل‌تکیه دیده بشی.",
    description: "پایین صورت کوچک را حجیم، محکم و باثبات می‌کند.",
  }),
  makeItem({
    key: "ducktail", nameFa: "داک‌تیل زاویه‌دار", englishName: "Ducktail Beard",
    categoryId: "b_full_long", categoryLabelFa: "پرپشت و بلند", lengthCategory: "long", lengthLabelFa: "۱۸ تا ۲۵ میلی‌متر",
    densityNeeded: "high", densityLabelFa: "پر و یکدست", maintenanceLevel: "زیاد", maintenanceScore: 3, growthTimeFa: "۶ تا ۸ هفته",
    keywords: ["داک‌تیل", "دم اردکی", "ریش نوک‌تیز", "Ducktail"], visualWeight: "bold",
    solvesGoals: ["lengthen_lower_third", "define_jaw_angles", "shorten_upper_third"], conflictsWithGoals: ["shorten_lower_third"],
    allowedPatterns: ["full_even"],
    bestFor: ["round", "heart", "oval"], goodFor: ["square"], avoidFor: ["oblong", "diamond"],
    cheeksMm: "5–8 mm", chinMm: "18–25 mm", dontDoFa: "اگر چانه‌ت کشیده‌ست این مدل پایین صورتت رو درازتر نشون میده.",
    vibeSeenAsFa: "این مدل باعث میشه باجذبه، جسور و خوش‌استایل دیده بشی.",
    description: "قوی‌ترین ابزار برای بلندتر کردن چانه کوتاه و زاویه دادن به صورت گرد.",
  }),
  makeItem({
    key: "hollywoodian", nameFa: "ریش هالیوودی", englishName: "Hollywoodian",
    categoryId: "b_full_long", categoryLabelFa: "پرپشت و بلند", lengthCategory: "medium", lengthLabelFa: "۱۰ تا ۱۶ میلی‌متر",
    densityNeeded: "medium", densityLabelFa: "متوسط تا پر", maintenanceLevel: "متوسط", maintenanceScore: 2, growthTimeFa: "۴ تا ۵ هفته",
    keywords: ["هالیوودی", "بدون خط گوش", "Hollywoodian"], visualWeight: "medium",
    solvesGoals: ["lengthen_lower_third", "define_jaw_angles"], conflictsWithGoals: ["shorten_lower_third"],
    allowedPatterns: ["full_even", "patchy_cheeks"],
    bestFor: ["round", "oval", "heart"], goodFor: ["square"], avoidFor: ["oblong"],
    cheeksMm: "0 mm (بدون بغل)", chinMm: "10–16 mm", dontDoFa: "کنار گوش رو بی‌نظم رها نکن تا خط تمیز فک حفظ بشه.",
    vibeSeenAsFa: "این مدل باعث میشه متفاوت، جذاب و بااعتمادبه‌نفس دیده بشی.",
    description: "چانه و فک را قوی می‌کند بدون اینکه شقیقه و بغل صورت را پهن کند.",
  }),
  makeItem({
    key: "verdi", nameFa: "ریش وردی", englishName: "Verdi Beard",
    categoryId: "b_full_long", categoryLabelFa: "پرپشت و بلند", lengthCategory: "medium", lengthLabelFa: "۱۴ تا ۱۸ میلی‌متر",
    densityNeeded: "high", densityLabelFa: "پر و یکدست", maintenanceLevel: "زیاد", maintenanceScore: 3, growthTimeFa: "۵ تا ۶ هفته",
    keywords: ["وردی", "سبیل چرخان با ریش", "Verdi"], visualWeight: "bold",
    solvesGoals: ["lengthen_lower_third", "soften_jaw_angles"], conflictsWithGoals: ["shorten_lower_third"],
    allowedPatterns: ["full_even"],
    bestFor: ["square", "oval", "heart"], goodFor: ["diamond"], avoidFor: ["oblong", "round"],
    cheeksMm: "8–12 mm", chinMm: "14–18 mm", dontDoFa: "اگر حوصله مراقبت روزانه از سبیل رو نداری گزینه کم‌دردسرتری انتخاب کن.",
    vibeSeenAsFa: "این مدل باعث میشه خوش‌ذوق، خاص و باسلیقه دیده بشی.",
    description: "چانه گرد و پر همراه با سبیل شاخص.",
  }),
  makeItem({
    key: "garibaldi", nameFa: "ریش گاریبالدی", englishName: "Garibaldi Beard",
    categoryId: "b_full_long", categoryLabelFa: "پرپشت و بلند", lengthCategory: "long", lengthLabelFa: "۱۶ تا ۲۲ میلی‌متر",
    densityNeeded: "high", densityLabelFa: "پر و یکدست", maintenanceLevel: "متوسط", maintenanceScore: 2, growthTimeFa: "۶ تا ۸ هفته",
    keywords: ["گاریبالدی", "ته‌گرد پهن", "Garibaldi"], visualWeight: "bold",
    solvesGoals: ["soften_jaw_angles", "lengthen_lower_third"], conflictsWithGoals: ["shorten_lower_third", "define_jaw_angles"],
    allowedPatterns: ["full_even"],
    bestFor: ["square", "heart", "diamond", "oval"], goodFor: [], avoidFor: ["round", "oblong"],
    cheeksMm: "10–14 mm", chinMm: "16–22 mm", dontDoFa: "روی صورت گرد خیلی پهن‌تر نشون میده.",
    vibeSeenAsFa: "این مدل باعث میشه صمیمی، گرم و بااعتمادبه‌نفس دیده بشی.",
    description: "تیزی چانه یا فک خیلی مربعی را به‌زیبایی نرم می‌کند.",
  }),
  makeItem({
    key: "imperial_full", nameFa: "ریش امپریال بلند", englishName: "Imperial Full",
    categoryId: "b_full_long", categoryLabelFa: "پرپشت و بلند", lengthCategory: "long", lengthLabelFa: "۲۲ تا ۳۰ میلی‌متر",
    densityNeeded: "high", densityLabelFa: "خیلی پر و یکدست", maintenanceLevel: "زیاد", maintenanceScore: 3, growthTimeFa: "۸ تا ۱۰ هفته",
    keywords: ["امپریال", "ریش بلند پرپشت", "Imperial"], visualWeight: "bold",
    solvesGoals: ["lengthen_lower_third", "shorten_upper_third"], conflictsWithGoals: ["shorten_lower_third"],
    allowedPatterns: ["full_even"],
    bestFor: ["oval", "heart"], goodFor: ["diamond"], avoidFor: ["round", "oblong"],
    cheeksMm: "12–16 mm", chinMm: "22–30 mm", dontDoFa: "بدون شانه و روغن ریش ظاهر خشکی می‌گیره.",
    vibeSeenAsFa: "این مدل باعث میشه پرحضور، باصلابت و کلاسیک دیده بشی.",
    description: "حداکثر وزن بصری در پایین صورت برای پیشانی بسیار بلند یا پهن.",
  }),
  makeItem({
    key: "bandholz", nameFa: "ریش بندولتز (آزاد طبیعی)", englishName: "Bandholz Beard",
    categoryId: "b_full_long", categoryLabelFa: "پرپشت و بلند", lengthCategory: "long", lengthLabelFa: "۲۵+ میلی‌متر",
    densityNeeded: "high", densityLabelFa: "خیلی پر و یکدست", maintenanceLevel: "متوسط", maintenanceScore: 2, growthTimeFa: "۱۰+ هفته",
    keywords: ["بندولتز", "ریش آزاد", "ریش بلند طبیعی", "Bandholz"], visualWeight: "bold",
    solvesGoals: ["lengthen_lower_third"], conflictsWithGoals: ["shorten_lower_third"],
    allowedPatterns: ["full_even"],
    bestFor: ["oval", "heart"], goodFor: ["diamond", "square"], avoidFor: ["round", "oblong"],
    cheeksMm: "15–20 mm", chinMm: "25+ mm", dontDoFa: "برای جثه خیلی ظریف یا صورت کشیده سنگین میشه.",
    vibeSeenAsFa: "این مدل باعث میشه آزاد، خونسرد و مستقل دیده بشی.",
    description: "مدل بلند و طبیعی برای صورت‌های متعادل یا چانه‌های خیلی عقب.",
  }),

  // ===== کتگوری ۴: متمرکز روی چانه و دور دهان (۶ مدل) =====
  makeItem({
    key: "full_goatee", nameFa: "ریش بزی کامل (پروفسوری)", englishName: "Circle Beard / Full Goatee",
    categoryId: "b_chin_focus", categoryLabelFa: "بزی و دور دهان", lengthCategory: "short", lengthLabelFa: "۸ تا ۱۲ میلی‌متر",
    densityNeeded: "low", densityLabelFa: "مناسب گونه کم‌پشت", maintenanceLevel: "متوسط", maintenanceScore: 2, growthTimeFa: "۲ تا ۳ هفته",
    keywords: ["پروفسوری", "ریش بزی", "سیرکل", "Circle Beard", "Goatee"], visualWeight: "medium",
    solvesGoals: ["lengthen_lower_third", "define_jaw_angles"], conflictsWithGoals: ["shorten_lower_third"],
    allowedPatterns: ["full_even", "patchy_cheeks", "sparse"],
    bestFor: ["round", "oval", "heart", "diamond"], goodFor: ["square"], avoidFor: ["oblong"],
    cheeksMm: "0 mm", chinMm: "8–12 mm", dontDoFa: "عرضش رو از گوشه لبت بیرون‌تر نبر تا متوازن بمونه.",
    vibeSeenAsFa: "این مدل باعث میشه دقیق، کلاسیک و قابل‌اعتماد دیده بشی.",
    description: "تمرکز هوشمندانه روی چانه بدون پهن کردن گونه‌ها؛ عالی برای گونه کم‌پشت.",
  }),
  makeItem({
    key: "extended_goatee", nameFa: "ریش بزی کشیده", englishName: "Extended Goatee",
    categoryId: "b_chin_focus", categoryLabelFa: "بزی و دور دهان", lengthCategory: "short", lengthLabelFa: "۱۰ تا ۱۴ میلی‌متر",
    densityNeeded: "low", densityLabelFa: "مناسب گونه کم‌پشت", maintenanceLevel: "متوسط", maintenanceScore: 2, growthTimeFa: "۳ هفته",
    keywords: ["بزی پهن", "بزی کشیده", "Extended Goatee"], visualWeight: "medium",
    solvesGoals: ["lengthen_lower_third", "define_jaw_angles"], conflictsWithGoals: [],
    allowedPatterns: ["full_even", "patchy_cheeks"],
    bestFor: ["round", "oval", "heart"], goodFor: ["square"], avoidFor: ["oblong"],
    cheeksMm: "0–2 mm", chinMm: "10–14 mm", dontDoFa: "روی صورت کشیده چانه رو بلند نکن.",
    vibeSeenAsFa: "این مدل باعث میشه ساختارمند، مطمئن و مرتب دیده بشی.",
    description: "هم چانه را بلندتر و هم کمی زاویه فک را پرتر نشان می‌دهد.",
  }),
  makeItem({
    key: "petite_goatee", nameFa: "ریش چانه مینیمال (سول‌پچ)", englishName: "Petite Goatee / Soul Patch",
    categoryId: "b_chin_focus", categoryLabelFa: "بزی و دور دهان", lengthCategory: "clean", lengthLabelFa: "۶ تا ۱۰ میلی‌متر",
    densityNeeded: "low", densityLabelFa: "خیلی کم", maintenanceLevel: "آسان", maintenanceScore: 1, growthTimeFa: "۲ هفته",
    keywords: ["سول‌پچ", "پروفسوری ریز", "Soul Patch"], visualWeight: "light",
    solvesGoals: ["lengthen_lower_third"], conflictsWithGoals: [],
    allowedPatterns: ["full_even", "patchy_cheeks", "unconnected", "sparse"],
    bestFor: ["oval", "heart", "square"], goodFor: ["round", "diamond"], avoidFor: [],
    cheeksMm: "0 mm", chinMm: "6–10 mm", dontDoFa: "خیلی باریک و بی‌تقارن کوتاهش نکن.",
    vibeSeenAsFa: "این مدل باعث میشه ساده، متفاوت و راحت دیده بشی.",
    description: "تنها یک تأکید عمودی کوچک روی نوک چانه؛ عالی برای ریش‌های خیلی کم‌پشت.",
  }),
  makeItem({
    key: "van_dyke", nameFa: "ریش ون دایک", englishName: "Van Dyke",
    categoryId: "b_chin_focus", categoryLabelFa: "بزی و دور دهان", lengthCategory: "medium", lengthLabelFa: "۱۲ تا ۱۸ میلی‌متر",
    densityNeeded: "low", densityLabelFa: "عالی برای ریش جدا", maintenanceLevel: "متوسط", maintenanceScore: 2, growthTimeFa: "۳ تا ۴ هفته",
    keywords: ["ون دایک", "سبیل جدا و چانه", "Van Dyke"], visualWeight: "medium",
    solvesGoals: ["lengthen_lower_third", "define_jaw_angles"], conflictsWithGoals: ["shorten_lower_third"],
    allowedPatterns: ["full_even", "patchy_cheeks", "unconnected", "sparse"],
    bestFor: ["round", "heart", "oval"], goodFor: ["diamond"], avoidFor: ["oblong"],
    cheeksMm: "0 mm", chinMm: "12–18 mm", dontDoFa: "اگر پایین صورتت خودش کشیده‌ست انتخاب نکن.",
    vibeSeenAsFa: "این مدل باعث میشه خوش‌فکر، خاص و باکلاس دیده بشی.",
    description: "سبیل جدا و چانه نوک‌تیز؛ بهترین گزینه برای ریش‌های متصل‌نشده.",
  }),
  makeItem({
    key: "balbo", nameFa: "ریش بالبو", englishName: "Balbo",
    categoryId: "b_chin_focus", categoryLabelFa: "بزی و دور دهان", lengthCategory: "medium", lengthLabelFa: "۱۰ تا ۱۵ میلی‌متر",
    densityNeeded: "low", densityLabelFa: "عالی برای گونه خالی", maintenanceLevel: "متوسط", maintenanceScore: 2, growthTimeFa: "۳ تا ۴ هفته",
    keywords: ["بالبو", "ریش آیرون‌من", "Balbo"], visualWeight: "medium",
    solvesGoals: ["define_jaw_angles", "lengthen_lower_third"], conflictsWithGoals: [],
    allowedPatterns: ["full_even", "patchy_cheeks", "unconnected"],
    bestFor: ["oval", "round", "heart", "square"], goodFor: ["diamond"], avoidFor: ["oblong"],
    cheeksMm: "0 mm", chinMm: "10–15 mm", dontDoFa: "خط زیر لب و چانه رو کاملاً متقارن نگه دار.",
    vibeSeenAsFa: "این مدل باعث میشه پرانرژی، جذاب و متمایز دیده بشی.",
    description: "خط فک مرکزی شارپ و شیک؛ بدون نیاز به ریش روی گونه‌ها.",
  }),
  makeItem({
    key: "anchor", nameFa: "ریش لنگری (Anchor)", englishName: "Anchor Beard",
    categoryId: "b_chin_focus", categoryLabelFa: "بزی و دور دهان", lengthCategory: "medium", lengthLabelFa: "۱۰ تا ۱۴ میلی‌متر",
    densityNeeded: "low", densityLabelFa: "عالی برای گونه کم‌پشت", maintenanceLevel: "زیاد", maintenanceScore: 3, growthTimeFa: "۳ تا ۴ هفته",
    keywords: ["لنگر", "ریش لنگری", "Anchor"], visualWeight: "medium",
    solvesGoals: ["lengthen_lower_third", "define_jaw_angles"], conflictsWithGoals: ["shorten_lower_third"],
    allowedPatterns: ["full_even", "patchy_cheeks", "unconnected"],
    bestFor: ["round", "heart", "oval"], goodFor: ["diamond", "square"], avoidFor: ["oblong"],
    cheeksMm: "0 mm", chinMm: "10–14 mm", dontDoFa: "تیزی مرکز چانه رو با گوشه‌های دهان ناهماهنگ نزن.",
    vibeSeenAsFa: "این مدل باعث میشه تیز، شیک‌پوش و بااعتمادبه‌نفس دیده بشی.",
    description: "برای چانه‌های کوتاه یا عقب‌رفته زاویه‌ای قوی و مدرن می‌سازد.",
  }),

  // ===== کتگوری ۵: خطی و جانبی (۳ مدل) =====
  makeItem({
    key: "chin_strap", nameFa: "آنکادر خطی (چن‌استرپ)", englishName: "Chin Strap",
    categoryId: "b_linear", categoryLabelFa: "خطی و جانبی", lengthCategory: "short", lengthLabelFa: "۳ تا ۵ میلی‌متر",
    densityNeeded: "medium", densityLabelFa: "متوسط", maintenanceLevel: "زیاد", maintenanceScore: 3, growthTimeFa: "۲ هفته",
    keywords: ["چن استرپ", "خط فک نازک", "آنکادر فک", "Chin Strap"], visualWeight: "light",
    solvesGoals: ["define_jaw_angles"], conflictsWithGoals: [],
    allowedPatterns: ["full_even", "patchy_cheeks"],
    bestFor: ["round", "oval"], goodFor: ["heart"], avoidFor: ["square", "oblong"],
    cheeksMm: "3–5 mm خط باریک", chinMm: "3–5 mm", dontDoFa: "خط رو روی چانه بالا نکش چون فک کوچیک‌تر دیده میشه.",
    vibeSeenAsFa: "این مدل باعث میشه ورزشی، دقیق و سرحال دیده بشی.",
    description: "مرز واضح برای فک‌های گرد یا نرم.",
  }),
  makeItem({
    key: "chin_curtain", nameFa: "پرده چانه (بدون سبیل)", englishName: "Chin Curtain",
    categoryId: "b_linear", categoryLabelFa: "خطی و جانبی", lengthCategory: "short", lengthLabelFa: "۸ تا ۱۲ میلی‌متر",
    densityNeeded: "medium", densityLabelFa: "متوسط تا پر", maintenanceLevel: "متوسط", maintenanceScore: 2, growthTimeFa: "۳ هفته",
    keywords: ["پرده چانه", "ریش بدون سبیل", "Chin Curtain"], visualWeight: "medium",
    solvesGoals: ["lengthen_lower_third", "define_jaw_angles"], conflictsWithGoals: [],
    allowedPatterns: ["full_even", "unconnected"],
    bestFor: ["oval", "heart", "round"], goodFor: ["square"], avoidFor: ["oblong", "triangle"],
    cheeksMm: "6–8 mm", chinMm: "8–12 mm", dontDoFa: "اگه فاصله بینی تا لبت بلنده نبود سبیل اون بخش رو خالی‌تر نشون میده.",
    vibeSeenAsFa: "این مدل باعث میشه ساده، محکم و بی‌تکلف دیده بشی.",
    description: "فک پایین را پهن‌تر و پرتر نشان می‌دهد.",
  }),
  makeItem({
    key: "mutton_chops", nameFa: "سایدبرن کلاسیک", englishName: "Mutton Chops",
    categoryId: "b_linear", categoryLabelFa: "خطی و جانبی", lengthCategory: "short", lengthLabelFa: "۶ تا ۱۲ میلی‌متر جانبی",
    densityNeeded: "high", densityLabelFa: "پر در بغل‌ها", maintenanceLevel: "متوسط", maintenanceScore: 2, growthTimeFa: "۳ هفته",
    keywords: ["سایدبرن", "خط ریش پهن", "Mutton Chops"], visualWeight: "bold",
    solvesGoals: ["add_side_width", "shorten_lower_third"], conflictsWithGoals: ["define_jaw_angles"],
    allowedPatterns: ["full_even"],
    bestFor: ["oblong", "diamond"], goodFor: ["oval"], avoidFor: ["round", "triangle"],
    cheeksMm: "6–12 mm", chinMm: "0–2 mm", dontDoFa: "روی صورت گرد اصلاً انتخاب نکن.",
    vibeSeenAsFa: "این مدل باعث میشه خاص، قدیمی‌دوست و راحت دیده بشی.",
    description: "افزودن عرض به کنار صورت، مناسب صورت‌های کشیده.",
  }),

  // ===== کتگوری ۶: سبیل تخصصی + برداستاش (۴ مدل) =====
  makeItem({
    key: "beardstache", nameFa: "برداستاش (سبیل پر + ته‌ریش)", englishName: "Beardstache",
    categoryId: "b_mustache", categoryLabelFa: "سبیل و برداستاش", lengthCategory: "short", lengthLabelFa: "سبیل ۸–۱۰ / صورت ۲–۳ mm",
    densityNeeded: "medium", densityLabelFa: "دور دهان پر", maintenanceLevel: "هر ۳–۴ روز", maintenanceScore: 2, growthTimeFa: "۳ هفته",
    keywords: ["برداستاش", "سبیل برجسته", "Beardstache"], visualWeight: "medium",
    solvesGoals: ["break_long_midface", "shorten_lower_third"], conflictsWithGoals: [],
    allowedPatterns: ["full_even", "patchy_cheeks", "unconnected", "sparse"],
    bestFor: ["oblong", "oval", "square", "diamond"], goodFor: ["round", "heart"], avoidFor: [],
    cheeksMm: "2–3 mm", chinMm: "2–3 mm (سبیل 8–10 mm)", dontDoFa: "اگر فاصله بین بینی و لبت خیلی کوتاهه سبیل رو کمتر پهن کن.",
    vibeSeenAsFa: "این مدل باعث میشه خوش‌تیپ، به‌روز و بااعتمادبه‌نفس دیده بشی.",
    description: "بهترین خط افقی برای شکستن میانه و پایین صورت کشیده؛ عالی برای گونه کم‌پشت.",
  }),
  makeItem({
    key: "chevron_mustache", nameFa: "سبیل شورون", englishName: "Chevron Mustache",
    categoryId: "b_mustache", categoryLabelFa: "سبیل و برداستاش", lengthCategory: "short", lengthLabelFa: "۶ تا ۱۰ میلی‌متر",
    densityNeeded: "medium", densityLabelFa: "سبیل پر", maintenanceLevel: "هفتگی", maintenanceScore: 2, growthTimeFa: "۳ تا ۴ هفته",
    keywords: ["شورون", "سبیل پهن کلاسیک", "Chevron"], visualWeight: "medium",
    solvesGoals: ["break_long_midface", "shorten_lower_third"], conflictsWithGoals: [],
    allowedPatterns: ["full_even", "patchy_cheeks", "unconnected", "sparse"],
    bestFor: ["oval", "square", "oblong"], goodFor: ["diamond", "round"], avoidFor: [],
    cheeksMm: "0 mm", chinMm: "0 mm (سبیل 6–10 mm)", dontDoFa: "گوشه سبیل رو خیلی پایین‌تر از گوشه لبت نیار.",
    vibeSeenAsFa: "این مدل باعث میشه مردانه، جدی و صمیمی دیده بشی.",
    description: "عالی برای فاصله بینی تا لب بالا بلند و تقویت خط وسط صورت.",
  }),
  makeItem({
    key: "handlebar_mustache", nameFa: "سبیل هندل‌بار", englishName: "Handlebar Mustache",
    categoryId: "b_mustache", categoryLabelFa: "سبیل و برداستاش", lengthCategory: "medium", lengthLabelFa: "نوک تاب‌داده",
    densityNeeded: "high", densityLabelFa: "سبیل پر", maintenanceLevel: "زیاد", maintenanceScore: 3, growthTimeFa: "۶+ هفته",
    keywords: ["هندل‌بار", "سبیل چرخان", "Handlebar"], visualWeight: "bold",
    solvesGoals: ["add_side_width", "break_long_midface"], conflictsWithGoals: [],
    allowedPatterns: ["full_even", "patchy_cheeks", "unconnected"],
    bestFor: ["oblong", "oval", "heart"], goodFor: ["square"], avoidFor: ["round"],
    cheeksMm: "0 mm", chinMm: "0 mm (نوک تاب‌داده)", dontDoFa: "روی دهان خیلی جمع بیش‌ازحد پهن و سنگین نکن.",
    vibeSeenAsFa: "این مدل باعث میشه خلاق، گرم و به‌یادماندنی دیده بشی.",
    description: "عرض افقی ملایم بالای لب برای صورت‌های متوازن و کشیده.",
  }),
  makeItem({
    key: "pencil_mustache", nameFa: "سبیل مدادی", englishName: "Pencil Mustache",
    categoryId: "b_mustache", categoryLabelFa: "سبیل و برداستاش", lengthCategory: "clean", lengthLabelFa: "۲ تا ۴ میلی‌متر باریک",
    densityNeeded: "low", densityLabelFa: "کم تا متوسط", maintenanceLevel: "هر ۲ روز", maintenanceScore: 2, growthTimeFa: "۱۰ روز",
    keywords: ["سبیل نازک", "مدادی", "Pencil"], visualWeight: "light",
    solvesGoals: ["shorten_lower_third"], conflictsWithGoals: ["break_long_midface"],
    allowedPatterns: ["full_even", "patchy_cheeks", "unconnected", "sparse"],
    bestFor: ["oval", "diamond", "heart"], goodFor: ["square"], avoidFor: ["oblong"],
    cheeksMm: "0 mm", chinMm: "0 mm (سبیل 2–4 mm)", dontDoFa: "اگه فاصله بینی تا لبت بلنده این سبیل اون بخش رو خالی‌تر نشون میده.",
    vibeSeenAsFa: "این مدل باعث میشه کلاسیک، تمیز و خوش‌سلیقه دیده بشی.",
    description: "بهترین گزینه سبیل برای فاصله بینی تا لب بالا کوتاه و صورت ظریف.",
  }),
];

export function getBeardMatchScore(item: BeardStyleCatalogItem, shape: FaceShapeId): number {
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

export function getBeardsForFaceShape(shape: FaceShapeId): {
  recommended: BeardStyleCatalogItem[];
  avoid: BeardStyleCatalogItem[];
} {
  const best = BEARD_STYLES.filter((b) => b.bestFor.includes(shape));
  const good = BEARD_STYLES.filter((b) => !b.bestFor.includes(shape) && b.goodFor.includes(shape));
  const avoid = BEARD_STYLES.filter((b) => b.avoidFor.includes(shape));
  return {
    recommended: [...best, ...good],
    avoid,
  };
}
