import { BeardStyleKey, FaceShapeId } from "../types/face";

export type BeardLengthCategory = "clean" | "short" | "medium" | "long";
export type BeardDensityNeeded = "low" | "medium" | "high";

export interface BeardStyleCatalogItem {
  key: BeardStyleKey;
  nameFa: string;
  englishName: string;
  lengthCategory: BeardLengthCategory;
  lengthLabelFa: string;
  densityNeeded: BeardDensityNeeded;
  densityLabelFa: string;
  maintenanceLevel: string;
  maintenanceScore: 1 | 2 | 3;
  growthTimeFa: string;
  styleVibeFa: string;
  bestFor: FaceShapeId[];
  goodFor: FaceShapeId[];
  avoidFor: FaceShapeId[];
  cheeksMm: string;
  chinMm: string;
  mustacheRule: string;
  cheekLineRule: string;
  neckLineRule: string;
  toolsFa: string;
  description: string;
  shapeBenefit: Partial<Record<FaceShapeId, string>>;
  avoidReason?: Partial<Record<FaceShapeId, string>>;
}

export const BEARD_STYLES: BeardStyleCatalogItem[] = [
  {
    key: "clean_shaven",
    nameFa: "تراشیده کامل (شش‌تیغ)",
    englishName: "Clean Shaven",
    lengthCategory: "clean",
    lengthLabelFa: "بدون ریش",
    densityNeeded: "low",
    densityLabelFa: "مناسب همه تراکم‌ها",
    maintenanceLevel: "نگهداری روزانه",
    maintenanceScore: 2,
    growthTimeFa: "فوری",
    styleVibeFa: "رسمی و مینیمال",
    bestFor: ["oval", "square", "heart"],
    goodFor: ["diamond"],
    avoidFor: ["round", "triangle"],
    cheeksMm: "۰ میلی‌متر",
    chinMm: "۰ میلی‌متر",
    mustacheRule: "کاملاً اصلاح‌شده و هم‌سطح پوست",
    cheekLineRule: "بدون خط؛ پوست صاف و مرطوب‌شده",
    neckLineRule: "اصلاح کامل در جهت رشد مو برای پیشگیری از جوش",
    toolsFa: "تیغ تمیز، فوم مرطوب‌کننده و افترشیو بدون الکل",
    description:
      "بهترین گزینه برای نشان دادن ساختار طبیعی استخوان فک، لب‌ها و گونه؛ همچنین انتخاب بی‌نقص برای کسانی که ریش نامنظم یا کم‌پشت دارند.",
    shapeBenefit: {
      oval: "تقارن و خطوط طبیعی صورت بیضی را بدون هیچ پوشش اضافی به زیباترین شکل نمایان می‌کند.",
      square: "استخوان‌بندی قوی و زاویه‌دار فک مربعی را به‌طور کامل برجسته می‌کند.",
      heart: "چهره را جوان، تمیز و باز نشان می‌دهد و با استایل‌های رسمی بسیار هماهنگ است.",
    },
    avoidReason: {
      round: "سایه و زاویه‌سازی فک را حذف می‌کند و گردی صورت را بیشتر نشان می‌دهد.",
      triangle: "بدون کنترل حجمی یا تاکید بر چانه، پهنای خط فک را عریض‌تر جلوه می‌دهد.",
    },
  },
  {
    key: "light_stubble",
    nameFa: "ته‌ریش سبک (۲ تا ۳ روزه)",
    englishName: "Light Stubble",
    lengthCategory: "short",
    lengthLabelFa: "ته‌ریش بسیار کوتاه",
    densityNeeded: "low",
    densityLabelFa: "مناسب تراکم کم تا متوسط",
    maintenanceLevel: "نگهداری آسان",
    maintenanceScore: 1,
    growthTimeFa: "۲ تا ۳ روز",
    styleVibeFa: "روزمره و مرتب",
    bestFor: ["oval", "square", "oblong", "diamond"],
    goodFor: ["heart", "triangle"],
    avoidFor: ["round"],
    cheeksMm: "۱ تا ۲ میلی‌متر",
    chinMm: "۱.۵ تا ۲.۵ میلی‌متر",
    mustacheRule: "هم‌اندازه ته‌ریش گونه‌ها با تمیزکاری بالای لب",
    cheekLineRule: "طبیعی؛ فقط موهای پراکنده بالای خط گونه برداشته شود",
    neckLineRule: "یک انگشت بالای سیب آدم به‌صورت نرم و محو",
    toolsFa: "ماشین اصلاح خط‌زن با شانه ۱ و ۲ میلی‌متری",
    description:
      "سایه‌ای سبک و تمیز روی پوست که بدون شلوغی، کنتراست ملایم اطراف فک ایجاد می‌کند و تقریباً با هر استایلی سازگار است.",
    shapeBenefit: {
      oval: "تناسبات کلاسیک چهره بیضی را حفظ کرده و طراوت و مرتبی می‌دهد.",
      square: "تیزی فک مربعی را حفظ کرده و ظاهری مدرن و بی‌تکلف می‌سازد.",
      oblong: "بدون افزایش طول عمودی چانه، سایه‌ای متعادل به نیمه پایینی صورت می‌دهد.",
      diamond: "تضاد لطیفی میان گونه‌های برجسته و خط فک ایجاد می‌کند.",
    },
    avoidReason: {
      round: "حجم و کشیدگی کافی برای تعریف کردن فک صورت گرد ایجاد نمی‌کند.",
    },
  },
  {
    key: "heavy_stubble",
    nameFa: "ته‌ریش پر و یکدست",
    englishName: "Heavy Stubble",
    lengthCategory: "short",
    lengthLabelFa: "ته‌ریش ۱۰ روزه",
    densityNeeded: "medium",
    densityLabelFa: "تراکم متوسط",
    maintenanceLevel: "نگهداری آسان",
    maintenanceScore: 1,
    growthTimeFa: "۷ تا ۱۰ روز",
    styleVibeFa: "جذاب و همه‌پسند",
    bestFor: ["oval", "square", "oblong", "heart"],
    goodFor: ["diamond", "triangle"],
    avoidFor: ["round"],
    cheeksMm: "۳ تا ۴ میلی‌متر",
    chinMm: "۴ تا ۵ میلی‌متر",
    mustacheRule: "۳.۵ تا ۴ میلی‌متر با لبه پایینی مرتب",
    cheekLineRule: "خط گونه طبیعی با تمیزکاری ظریف موهای پراکنده بالا",
    neckLineRule: "یک انگشت بالای سیب آدم با فید نرم به سمت گردن",
    toolsFa: "ماشین اصلاح دقیق با شانه ۳ و ۵ میلی‌متری",
    description:
      "ته‌ریش ۱۰ روزه با تراکم منظم که بافت مردانه ایجاد می‌کند بدون آنکه طول یا حجم اضافه‌ای به چانه تحمیل کند.",
    shapeBenefit: {
      oval: "استخوان‌بندی متوازن چهره بیضی را بدون پوشاندن زاویه فک نمایان نگه می‌دارد.",
      square: "زاویه‌های قوی فک مربعی را حفظ می‌کند و در عین حال تیزی بیش‌ازحد آن را لطیف‌تر می‌سازد.",
      oblong: "به صورت کشیده بدون اضافه کردن طول عمودی در چانه، کمی عرض بصری می‌بخشد.",
      heart: "بخش پایینی صورت قلبی را پرتر نشان می‌دهد و تضاد بین پیشانی پهن و چانه ظریف را کم می‌کند.",
    },
    avoidReason: {
      round: "به‌تنهایی کشیدگی کافی در ناحیه چانه برای لاغرتر نشان دادن صورت گرد ایجاد نمی‌کند.",
    },
  },
  {
    key: "short_boxed",
    nameFa: "ریش کوتاه و خط‌دار",
    englishName: "Short Boxed Beard",
    lengthCategory: "short",
    lengthLabelFa: "کوتاه و مرتب",
    densityNeeded: "medium",
    densityLabelFa: "تراکم متوسط تا بالا",
    maintenanceLevel: "نگهداری متوسط",
    maintenanceScore: 2,
    growthTimeFa: "۲ تا ۳ هفته",
    styleVibeFa: "رسمی و حرفه‌ای",
    bestFor: ["oval", "round", "diamond", "triangle"],
    goodFor: ["square", "heart"],
    avoidFor: [],
    cheeksMm: "۳ تا ۵ میلی‌متر",
    chinMm: "۶ تا ۸ میلی‌متر",
    mustacheRule: "کوتاه‌تر یا هم‌سطح گونه‌ها و کاملاً مرتب روی خط لب",
    cheekLineRule: "خط گونه تمیز و مستقیم با شیب ملایم به سمت گوشه لب",
    neckLineRule: "یک تا یک‌ونیم انگشت بالای سیب آدم با قوس منظم",
    toolsFa: "تریمر خط‌زن، قیچی ظریف و شانه ریز",
    description:
      "مدلی کلاسیک، خوش‌فرم و همه‌پسند با خط‌های تمیز روی گونه و گردن که ساختار فک را برجسته‌تر و مرتب‌تر نشان می‌دهد.",
    shapeBenefit: {
      oval: "توازن طبیعی صورت بیضی را حفظ کرده و بدون تغییر اغراق‌آمیز، فرم فک را خوش‌تراش می‌کند.",
      round: "با خطوط تیز در گونه و کمی بلندی بیشتر در چانه، به صورت گرد زاویه و کشیدگی می‌دهد.",
      diamond: "بخش پایینی صورت را کمی پرتر نشان می‌دهد و عرض گونه‌های برجسته را متعادل می‌کند.",
      triangle: "با کوتاه‌تر نگه داشتن کناره‌های فک و تمرکز روی چانه، پهنای فک را کنترل می‌کند.",
    },
  },
  {
    key: "fade_boxed",
    nameFa: "ریش باکس‌فید مدرن",
    englishName: "Faded Boxed Beard",
    lengthCategory: "medium",
    lengthLabelFa: "متوسط با فید شقیقه",
    densityNeeded: "medium",
    densityLabelFa: "تراکم متوسط تا بالا",
    maintenanceLevel: "نگهداری بالا",
    maintenanceScore: 3,
    growthTimeFa: "۳ تا ۴ هفته",
    styleVibeFa: "مدرن و شیک",
    bestFor: ["round", "oval", "square", "triangle"],
    goodFor: ["diamond", "heart"],
    avoidFor: ["oblong"],
    cheeksMm: "فید از ۱ تا ۶ میلی‌متر",
    chinMm: "۸ تا ۱۲ میلی‌متر (زاویه‌دار)",
    mustacheRule: "اتصال تمیز به چانه با لبه پایینی مشخص",
    cheekLineRule: "خط گونه شارپ و کمی مورب همراه با فید حرفه‌ای از کنار گوش",
    neckLineRule: "خط گردن دقیق و کمی بالاتر از سیب آدم",
    toolsFa: "کلیپر فید، تیغ خط‌زن و روغن ریش",
    description:
      "نسخه مدرن ریش خط‌دار که در شقیقه و خط ریش با فید نرم به پوست یا مو محو می‌شود و در چانه زاویه مشخص‌تری ایجاد می‌کند.",
    shapeBenefit: {
      round: "فید باریک در کناره‌ها و چانه زاویه‌دار، عرض صورت گرد را کاهش می‌دهد.",
      square: "زاویه فک را تیز و مدرن نگه داشته و تناسب فوق‌العاده‌ای با کوتاهی فید مو می‌سازد.",
      oval: "حجم و کنتراست بسیار جذابی به خطوط چهره متوازن بیضی می‌دهد.",
      triangle: "سبک شدن کنار گوش باعث می‌شود پهنای فک کنترل شود.",
    },
    avoidReason: {
      oblong: "باریک کردن کناره‌های شقیقه و بلندتر کردن چانه ممکن است طول صورت را بیشتر نشان دهد.",
    },
  },
  {
    key: "corporate_full",
    nameFa: "ریش کامل مرتب",
    englishName: "Corporate Full Beard",
    lengthCategory: "medium",
    lengthLabelFa: "متوسط و پر",
    densityNeeded: "high",
    densityLabelFa: "تراکم بالا",
    maintenanceLevel: "نگهداری متوسط",
    maintenanceScore: 2,
    growthTimeFa: "۴ تا ۶ هفته",
    styleVibeFa: "کلاسیک و باوقار",
    bestFor: ["oval", "oblong", "heart", "diamond"],
    goodFor: ["square"],
    avoidFor: ["triangle"],
    cheeksMm: "۸ تا ۱۲ میلی‌متر",
    chinMm: "۸ تا ۱۲ میلی‌متر (تخت و هم‌تراز)",
    mustacheRule: "مرتب و متناسب با پرپشتی ریش بدون پوشاندن لب",
    cheekLineRule: "خط گونه طبیعی و بالا برای پر کردن عرض میانه صورت",
    neckLineRule: "یک انگشت بالای سیب آدم با خط منظم",
    toolsFa: "برس موی طبیعی، روغن ریش و قیچی آرایشگری",
    description:
      "ریش کامل و یکنواخت با بلندی متوسط که کناره‌های صورت را پر می‌کند و در قسمت چانه کاملاً هم‌تراز و مرتب کوتاه می‌شود.",
    shapeBenefit: {
      oblong: "با پر کردن کناره‌های گونه و کوتاه نگه داشتن زیر چانه، نسبت عرض به طول صورت کشیده را متعادل می‌کند.",
      heart: "خط فک و چانه را پهن‌تر و قوی‌تر کرده و با پیشانی پهن هم‌تراز می‌سازد.",
      diamond: "فاصله بین گونه‌های برجسته و فک باریک را به‌خوبی پر و یکدست می‌کند.",
      oval: "ظاهری کلاسیک و باوقار می‌سازد و با تمام ابعاد چهره بیضی سازگار است.",
    },
    avoidReason: {
      triangle: "حجم زیاد در ناحیه فک، پهنای پایین صورت مثلثی را بیش از حد برجسته می‌کند.",
    },
  },
  {
    key: "ducktail",
    nameFa: "ریش داک‌تیل زاویه‌دار",
    englishName: "Ducktail",
    lengthCategory: "long",
    lengthLabelFa: "بلند و زاویه‌دار",
    densityNeeded: "high",
    densityLabelFa: "تراکم بالا",
    maintenanceLevel: "نگهداری بالا",
    maintenanceScore: 3,
    growthTimeFa: "۶ تا ۱۰ هفته",
    styleVibeFa: "جسور و تراش‌خورده",
    bestFor: ["round", "square"],
    goodFor: ["oval", "diamond"],
    avoidFor: ["oblong", "heart"],
    cheeksMm: "۴ تا ۶ میلی‌متر (فید به سمت بالا)",
    chinMm: "۱۵ تا ۲۵ میلی‌متر (مخروطی)",
    mustacheRule: "متوسط، مرتب و متصل به خطوط کناری ریش برای تکمیل فرم V",
    cheekLineRule: "شیب‌دار و کمی زاویه‌دار از شقیقه به سمت گوشه دهان",
    neckLineRule: "تمیز و هم‌راستا با زیر خط استخوان فک",
    toolsFa: "موم ریش، سشوار با باد ملایم، شانه دندانه ریز و قیچی",
    description:
      "در قسمت کناره‌ها کوتاه و جمع‌وجور است و به سمت مرکز چانه بلندتر و مخروطی می‌شود تا خط فک را کشیده و تیز جلوه دهد.",
    shapeBenefit: {
      round: "بهترین مدل برای ایجاد کشیدگی عمودی و شکستن حالت گردی در صورت‌های گرد است.",
      square: "چانه پهن و تخت صورت مربعی را کمی کشیده‌تر و متناسب‌تر می‌کند.",
    },
    avoidReason: {
      oblong: "به‌دلیل بلند بودن چانه، صورت مستطیلی را بیش از اندازه دراز نشان می‌دهد.",
      heart: "چانه ظریف و نوک‌تیز صورت قلبی را بیش از حد تیز و کشیده می‌کند.",
    },
  },
  {
    key: "imperial_full",
    nameFa: "ریش پرپشت بلند (کلاسیک امپریال)",
    englishName: "Full Power Beard",
    lengthCategory: "long",
    lengthLabelFa: "بلند و پرحجم",
    densityNeeded: "high",
    densityLabelFa: "تراکم بالا",
    maintenanceLevel: "نگهداری متوسط",
    maintenanceScore: 2,
    growthTimeFa: "۱۰ تا ۱۶ هفته",
    styleVibeFa: "قدرتمند و کلاسیک",
    bestFor: ["oval", "diamond", "heart"],
    goodFor: ["square"],
    avoidFor: ["round", "triangle", "oblong"],
    cheeksMm: "۱۵ تا ۲۵ میلی‌متر",
    chinMm: "۲۵ تا ۴۰ میلی‌متر (باساختار)",
    mustacheRule: "پر و حالت‌دار متصل به ریش کامل",
    cheekLineRule: "خط طبیعی گونه برای حداکثر پرپشتی و ابهت",
    neckLineRule: "پشتیبانی زیر فک بدون کوتاه کردن افراطی حجم پایین",
    toolsFa: "شامپو و روغن ریش، برس چوبی و بالم حالت‌دهنده",
    description:
      "مدل پرپشت و طولانی با نگهداری طبیعی‌تر که به مراقبت منظم رطوبتی و برس‌کشی برای جلوگیری از گره نیاز دارد.",
    shapeBenefit: {
      diamond: "تناسب پایین صورت را قدرتمند می‌کند و گونه‌های برجسته را کامل پوشش می‌دهد.",
      heart: "حجم گسترده در فک و چانه، تعادل بی‌نظیری با پیشانی پهن می‌سازد.",
      oval: "قالب متوازن بیضی به‌راحتی وزن بصری ریش بلند را تحمل می‌کند.",
    },
    avoidReason: {
      round: "اگر کناره‌ها کنترل نشوند، عرض صورت را بیشتر از حد نشان می‌دهد.",
      triangle: "حجم پایین صورت را دوچندان می‌کند.",
      oblong: "چهره کشیده را به‌شدت دراز جلوه می‌دهد.",
    },
  },
  {
    key: "garibaldi",
    nameFa: "ریش گاریبالدی",
    englishName: "Garibaldi",
    lengthCategory: "long",
    lengthLabelFa: "بلند و پهن در پایین",
    densityNeeded: "high",
    densityLabelFa: "تراکم بالا",
    maintenanceLevel: "نگهداری متوسط",
    maintenanceScore: 2,
    growthTimeFa: "۸ تا ۱۲ هفته",
    styleVibeFa: "طبیعی و هنری",
    bestFor: ["heart", "oblong", "diamond"],
    goodFor: ["oval"],
    avoidFor: ["round", "triangle"],
    cheeksMm: "۱۲ تا ۱۸ میلی‌متر",
    chinMm: "۱۵ تا ۲۰ میلی‌متر (پایین گرد و پهن)",
    mustacheRule: "سبیل یکدست و طبیعی متصل به بدنه ریش",
    cheekLineRule: "طبیعی و نسبتاً بالا روی گونه‌ها",
    neckLineRule: "فید نرم در زیر گردن با لبه پایینی گرد و پهن",
    toolsFa: "روغن ریش، برس نرم و قیچی شکل‌دهنده",
    description:
      "ریش پرپشت و طبیعی با انتهای گرد و پهن (نه نوک‌تیز) که حجم قابل‌توجهی به بخش پایینی و کناره‌های چهره اضافه می‌کند.",
    shapeBenefit: {
      heart: "چانه ظریف را با پایه‌ای پهن و گرد متعادل کرده و تعادل بصری با پیشانی پهن می‌سازد.",
      oblong: "به‌جای تیز کردن چانه، با حجم جانبی و انتهای گرد، کشیدگی صورت مستطیلی را مهار می‌کند.",
      diamond: "فک باریک صورت لوزی را به‌صورت چشمگیری پهن‌تر و قدرتمندتر نشان می‌دهد.",
    },
    avoidReason: {
      round: "حجم زیاد در طرفین و انتهای گرد، صورت گرد را پهن‌تر و کوتاه‌تر جلوه می‌دهد.",
      triangle: "حجم پایین صورت را دوچندان کرده و عدم تعادل با پیشانی باریک را تشدید می‌کند.",
    },
  },
  {
    key: "verdi",
    nameFa: "ریش وردی",
    englishName: "Verdi",
    lengthCategory: "medium",
    lengthLabelFa: "متوسط با سبیل برجسته",
    densityNeeded: "high",
    densityLabelFa: "تراکم بالا",
    maintenanceLevel: "نگهداری بالا",
    maintenanceScore: 3,
    growthTimeFa: "۶ تا ۸ هفته",
    styleVibeFa: "کلاسیک و متمایز",
    bestFor: ["oval", "oblong", "triangle"],
    goodFor: ["diamond", "heart"],
    avoidFor: ["round"],
    cheeksMm: "۸ تا ۱۰ میلی‌متر",
    chinMm: "۱۰ تا ۱۲ میلی‌متر (انتهای گرد)",
    mustacheRule: "سبیل پر، کمی بلند و حالت‌داده‌شده با واکس",
    cheekLineRule: "طبیعی و مرتب؛ سبیل پرتر و متمایز از ریش",
    neckLineRule: "یک انگشت بالای سیب آدم با لبه گرد",
    toolsFa: "واکس سبیل، شانه کوچک سبیل و قیچی دقیق",
    description:
      "ریش کوتاه تا متوسط با لبه پایینی گرد و یک سبیل پر و متمایز که نقطه کانونی را به بخش میانی و بالای دهان می‌آورد.",
    shapeBenefit: {
      triangle: "سبیل پر و برجسته، توجه را از خط فک پهن به سمت مرکز و بالای صورت منتقل می‌کند.",
      oblong: "انتهای گرد و حجم جانبی متوسط، طول صورت کشیده را به‌خوبی متعادل می‌کند.",
      oval: "استایلی کلاسیک و بسیار هماهنگ با ساختار متقارن چهره بیضی ایجاد می‌کند.",
    },
    avoidReason: {
      round: "لبه پایینی گرد همراه با حجم کناره‌ها می‌تواند صورت گرد را پرتر نشان دهد.",
    },
  },
  {
    key: "balbo",
    nameFa: "ریش بالبو",
    englishName: "Balbo",
    lengthCategory: "medium",
    lengthLabelFa: "متوسط بدون خط ریش",
    densityNeeded: "low",
    densityLabelFa: "عالی برای گونه‌های کم‌پشت",
    maintenanceLevel: "نگهداری بالا",
    maintenanceScore: 3,
    growthTimeFa: "۳ تا ۴ هفته",
    styleVibeFa: "شیک و مدرن",
    bestFor: ["round", "diamond", "heart"],
    goodFor: ["square", "oval"],
    avoidFor: ["oblong"],
    cheeksMm: "اصلاح‌شده (بدون اتصال به خط ریش)",
    chinMm: "۸ تا ۱۲ میلی‌متر",
    mustacheRule: "سبیل مستقل و مرتب بدون اتصال به چانه",
    cheekLineRule: "گونه‌ها کاملاً اصلاح‌شده؛ ریش فقط در امتداد لبه فک و چانه",
    neckLineRule: "کاملاً تمیز درست در زیر لبه فک",
    toolsFa: "تریمر دقیق، تیغ خط‌زن و ژل اصلاح شفاف",
    description:
      "ترکیب سبیل جداگانه با ریش لنگرمانند در چانه و امتداد خط فک بدون اتصال به خط ریش؛ بسیار مناسب برای کسانی که ریش گونه‌شان کم‌پشت است.",
    shapeBenefit: {
      round: "بدون اضافه کردن حجم به لپ‌ها، خط فک را کشیده‌تر و زاویه‌دارتر نشان می‌دهد.",
      diamond: "در ناحیه چانه و خط فک حجم متعادل می‌سازد و با گونه‌های پهن هماهنگی عالی ایجاد می‌کند.",
      heart: "به چانه باریک صورت قلبی عرض و استحکام بصری اضافه می‌کند.",
    },
    avoidReason: {
      oblong: "تمرکز عمودی روی چانه همراه با گونه‌های خالی، کشیدگی صورت مستطیلی را تشدید می‌کند.",
    },
  },
  {
    key: "van_dyke",
    nameFa: "ریش ون دایک",
    englishName: "Van Dyke",
    lengthCategory: "medium",
    lengthLabelFa: "متوسط و هنری",
    densityNeeded: "low",
    densityLabelFa: "مناسب گونه‌های خالی",
    maintenanceLevel: "نگهداری بالا",
    maintenanceScore: 3,
    growthTimeFa: "۳ تا ۵ هفته",
    styleVibeFa: "هنری و خاص",
    bestFor: ["round", "square", "triangle"],
    goodFor: ["oval"],
    avoidFor: ["oblong", "heart"],
    cheeksMm: "کاملاً اصلاح‌شده",
    chinMm: "۸ تا ۱۴ میلی‌متر (کمی زاویه‌دار)",
    mustacheRule: "سبیل خوش‌فرم و کاملاً جدا از ریش چانه",
    cheekLineRule: "گونه‌ها و کناره فک کاملاً تمیز؛ سبیل جدا از ریش چانه",
    neckLineRule: "زیر چانه تمیز و متمرکز",
    toolsFa: "خط‌زن باریک، تیغ اصلاح دقیق و واکس سبیل",
    description:
      "ترکیب سبیل خوش‌فرم و ریش چانه جداگانه که بدون افزودن حجم به فک، تمرکز را به مرکز صورت و طول چانه می‌برد.",
    shapeBenefit: {
      round: "با ایجاد خط عمودی در چانه و خالی گذاشتن گونه‌ها، صورت گرد را کشیده‌تر می‌کند.",
      square: "زاویه‌های پهن کنار فک را آزاد گذاشته و چانه را کمی باریک‌تر و کشیده‌تر نشان می‌دهد.",
      triangle: "پهنای فک را برجسته نمی‌کند و توجه بیننده را به سمت مرکز چهره و سبیل می‌کشد.",
    },
    avoidReason: {
      oblong: "چانه را بلندتر و گونه‌ها را لاغرتر نشان می‌دهد که برای صورت کشیده نامناسب است.",
      heart: "چانه باریک را تیزتر جلوه می‌دهد.",
    },
  },
  {
    key: "full_goatee",
    nameFa: "ریش بزی کامل (سیرکل)",
    englishName: "Circle Beard / Full Goatee",
    lengthCategory: "short",
    lengthLabelFa: "کوتاه و متمرکز",
    densityNeeded: "low",
    densityLabelFa: "مناسب گونه‌های کم‌پشت",
    maintenanceLevel: "نگهداری متوسط",
    maintenanceScore: 2,
    growthTimeFa: "۲ تا ۳ هفته",
    styleVibeFa: "کلاسیک و منظم",
    bestFor: ["square", "round", "triangle"],
    goodFor: ["oval", "diamond"],
    avoidFor: ["oblong", "heart"],
    cheeksMm: "اصلاح‌شده یا ته‌ریش ۱ میلی‌متری",
    chinMm: "۶ تا ۱۰ میلی‌متر",
    mustacheRule: "متصل و هم‌تراز با ریش دور دهان و چانه",
    cheekLineRule: "گونه‌ها و کناره‌های فک کاملاً تمیز و سبک",
    neckLineRule: "دقیقاً در امتداد زیر چانه بدون گسترش به گردن",
    toolsFa: "ماشین اصلاح چندسر و خط‌زن دقیق",
    description:
      "سبیل متصل به ریش چانه با لبه‌های نرم و گرد که توجه را به مرکز چهره جلب کرده و گوشه‌های فک را سبک نگه می‌دارد.",
    shapeBenefit: {
      square: "گردی نرم اطراف دهان و چانه، تیزی زاویه فک مربعی را متعادل می‌کند.",
      round: "بدون پهن کردن گونه‌ها، طول بصری چانه را بیشتر نشان می‌دهد.",
      triangle: "چون کناره‌های فک را خالی می‌گذارد، از عریض‌تر شدن فک صورت مثلثی جلوگیری می‌کند.",
    },
    avoidReason: {
      oblong: "با خالی گذاشتن گونه‌ها و تاکید روی چانه، چهره کشیده را بلندتر نشان می‌دهد.",
      heart: "باعث می‌شود چانه ظریف صورت قلبی باریک‌تر و نوک‌تیزتر به نظر برسد.",
    },
  },
  {
    key: "petite_goatee",
    nameFa: "ریش چانه مینیمال (سول‌پچ)",
    englishName: "Petite Goatee / Chin Puff",
    lengthCategory: "short",
    lengthLabelFa: "کوتاه و بسیار سبک",
    densityNeeded: "low",
    densityLabelFa: "مناسب کمترین تراکم",
    maintenanceLevel: "نگهداری آسان",
    maintenanceScore: 1,
    growthTimeFa: "۱ تا ۲ هفته",
    styleVibeFa: "مینیمال و مدرن",
    bestFor: ["round", "square", "oval"],
    goodFor: ["triangle"],
    avoidFor: ["oblong", "heart"],
    cheeksMm: "کاملاً اصلاح‌شده",
    chinMm: "۴ تا ۸ میلی‌متر فقط روی چانه",
    mustacheRule: "بدون سبیل یا سبیل بسیار کوتاه",
    cheekLineRule: "گونه‌ها و اطراف فک کاملاً تمیز و بدون خط",
    neckLineRule: "جمع‌وجور درست زیر برجستگی چانه",
    toolsFa: "تیغ اصلاح و خط‌زن باریک",
    description:
      "تمرکز سبک روی چانه بدون سبیل یا ریش گونه؛ گزینه‌ای تمیز و کم‌دردسر برای افزودن تاکید عمودی ملایم به پایین صورت.",
    shapeBenefit: {
      round: "نقطه کانونی در مرکز چانه ایجاد می‌کند تا گردی پایین صورت کاهش یابد.",
      square: "عرض پهن فک مربعی را کمی به سمت مرکز جمع می‌کند.",
      oval: "بسیار تمیز و متعادل روی چانه صورت بیضی می‌نشیند.",
    },
    avoidReason: {
      oblong: "چانه را بیش از حد کشیده و باریک جلوه می‌دهد.",
      heart: "تمرکز روی نوک چانه باریک تعادل صورت قلبی را برهم می‌زند.",
    },
  },
  {
    key: "anchor",
    nameFa: "ریش لنگری",
    englishName: "Anchor",
    lengthCategory: "short",
    lengthLabelFa: "کوتاه و گرافیکی",
    densityNeeded: "low",
    densityLabelFa: "مناسب گونه‌های خالی",
    maintenanceLevel: "نگهداری بالا",
    maintenanceScore: 3,
    growthTimeFa: "۲ تا ۳ هفته",
    styleVibeFa: "تراش‌خورده و خاص",
    bestFor: ["round", "square", "oval"],
    goodFor: ["triangle"],
    avoidFor: ["oblong"],
    cheeksMm: "اصلاح‌شده",
    chinMm: "۵ تا ۸ میلی‌متر",
    mustacheRule: "باریک و متقارن روی لب بالا",
    cheekLineRule: "خط باریک و ظریف در امتداد استخوان فک به سمت چانه",
    neckLineRule: "دقیقاً زیر لبه فک با تیغ یا خط‌زن تمیز شود",
    toolsFa: "تیغ شفاف خط‌انداز و تریمر ریز",
    description:
      "ریش ظریف در امتداد لبه فک متصل به ریش چانه و یک خط باریک زیر لب پایین همراه با سبیل؛ مشابه شکل لنگر.",
    shapeBenefit: {
      round: "بدون حجم اضافه در لپ‌ها، خط فک واضح و زاویه‌دار طراحی می‌کند.",
      square: "لبه فک مربعی را با جزئیات ظریف و مدرن کمی نرم‌تر و متعادل‌تر می‌سازد.",
      oval: "تناسبات چهره بیضی را با ظاهری شیک و دقیق برجسته می‌کند.",
    },
    avoidReason: {
      oblong: "حالت تیز در نوک چانه، طول صورت مستطیلی را بیشتر نشان می‌دهد.",
    },
  },
  {
    key: "chin_strap",
    nameFa: "ریش آنکادر خطی (چن‌استرپ)",
    englishName: "Chin Strap",
    lengthCategory: "short",
    lengthLabelFa: "خط باریک دور فک",
    densityNeeded: "medium",
    densityLabelFa: "تراکم متوسط روی فک",
    maintenanceLevel: "نگهداری بالا",
    maintenanceScore: 3,
    growthTimeFa: "۱۰ تا ۱۴ روز",
    styleVibeFa: "مدرن و هندسی",
    bestFor: ["oval", "heart", "diamond"],
    goodFor: ["square"],
    avoidFor: ["round", "triangle", "oblong"],
    cheeksMm: "خط باریک ۶ تا ۱۰ میلی‌متری روی استخوان فک",
    chinMm: "۴ تا ۶ میلی‌متر (یکدست)",
    mustacheRule: "بدون سبیل یا بسیار ظریف",
    cheekLineRule: "خط کاملاً صاف و قرینه در امتداد لبه پایینی گونه",
    neckLineRule: "تیغ‌زده دقیق درست زیر فک",
    toolsFa: "تیغ یک‌لبه دقیق و تریمر باریک",
    description:
      "نوار باریک و دقیق مو که از یک خط ریش تا خط ریش دیگر درست روی لبه استخوان فک کشیده می‌شود و قاب هندسی واضحی می‌سازد.",
    shapeBenefit: {
      oval: "اگر دقیق و ظریف اصلاح شود، زاویه فک صورت بیضی را تیزتر و مشخص‌تر نشان می‌دهد.",
      heart: "عرض بصری ملایمی به فک باریک صورت قلبی می‌دهد.",
      diamond: "لبه فک را پررنگ‌تر کرده و تضاد با گونه‌ها را متعادل می‌کند.",
    },
    avoidReason: {
      round: "گردی پایین صورت را دقیقاً قاب می‌گیرد و بیشتر به چشم می‌آورد.",
      triangle: "خط پررنگ روی فک پهن، عدم تعادل با پیشانی باریک را تشدید می‌کند.",
      oblong: "لبه‌های تیز عمودی بدون پرپشتی گونه، چهره را کشیده‌تر می‌کند.",
    },
  },
  {
    key: "chevron_mustache",
    nameFa: "سبیل شورون کلاسیک",
    englishName: "Chevron Mustache",
    lengthCategory: "clean",
    lengthLabelFa: "سبیل پر (بدون ریش)",
    densityNeeded: "medium",
    densityLabelFa: "تراکم بالا روی لب",
    maintenanceLevel: "نگهداری آسان",
    maintenanceScore: 1,
    growthTimeFa: "۳ تا ۴ هفته",
    styleVibeFa: "رترو و کاریزماتیک",
    bestFor: ["oval", "oblong", "triangle", "square"],
    goodFor: ["diamond"],
    avoidFor: ["round", "heart"],
    cheeksMm: "کاملاً اصلاح‌شده",
    chinMm: "کاملاً اصلاح‌شده (یا ته‌ریش ۱ میلی‌متری)",
    mustacheRule: "پرپشت و پهن روی خط لب بالایی؛ گوشه‌ها تا کنار لب",
    cheekLineRule: "پوست گونه‌ها و فک تمیز و بدون سایه اضافه",
    neckLineRule: "اصلاح کامل گردن و خط فک",
    toolsFa: "قیچی سبیل، شانه ریز و تیغ اصلاح صورت",
    description:
      "سبیل پر، کلاسیک و مرتب که روی خط لب بالایی قرار می‌گیرد و با ایجاد خط افقی قوی، نگاه را به مرکز چهره هدایت می‌کند.",
    shapeBenefit: {
      oblong: "خط افقی پرپشت روی لب، طول عمودی صورت کشیده را به بهترین شکل می‌شکند.",
      triangle: "تمرکز را از خط فک پهن به سمت میانه و بالای صورت منتقل می‌کند.",
      oval: "بسیار متعادل و خوش‌فرم روی تقارن طبیعی صورت بیضی می‌نشیند.",
      square: "با فک مربعی، ظاهری مقتدر و رترو می‌سازد.",
    },
    avoidReason: {
      round: "خط افقی در وسط صورت می‌تواند پهنای گونه‌ها را بیشتر نشان دهد.",
      heart: "بر نیمه بالایی تاکید می‌کند و چانه باریک را بی‌توازن نشان می‌دهد.",
    },
  },
  {
    key: "mutton_chops",
    nameFa: "ریش کناری / سایدبرن کلاسیک",
    englishName: "Friendly Mutton Chops",
    lengthCategory: "medium",
    lengthLabelFa: "پرپشت در کناره‌ها",
    densityNeeded: "high",
    densityLabelFa: "تراکم بالا روی گونه",
    maintenanceLevel: "نگهداری متوسط",
    maintenanceScore: 2,
    growthTimeFa: "۴ تا ۶ هفته",
    styleVibeFa: "متفاوت و کلاسیک",
    bestFor: ["oblong", "heart", "diamond"],
    goodFor: ["oval"],
    avoidFor: ["round", "triangle", "square"],
    cheeksMm: "۱۰ تا ۱۶ میلی‌متر (متصل به سبیل)",
    chinMm: "کاملاً اصلاح‌شده یا کوتاه‌تر (۰ تا ۲ میلی‌متر)",
    mustacheRule: "پر و متصل به حجم کناره‌های گونه",
    cheekLineRule: "گسترده از خط ریش به سمت گوشه دهان و سبیل",
    neckLineRule: "زیر چانه و گردن کاملاً تمیز",
    toolsFa: "ماشین اصلاح با شانه‌های متوسط و قیچی حالت‌دهنده",
    description:
      "مدلی شاخص با حجم پر روی کناره‌های گونه و سبیل و چانه اصلاح‌شده؛ مناسب برای افزودن عرض جانبی به صورت‌های کشیده و ظریف.",
    shapeBenefit: {
      oblong: "حجم جانبی روی گونه و چانه خالی، طول صورت کشیده را به‌طرز چشمگیری کوتاه‌تر نشان می‌دهد.",
      heart: "بخش پایینی کناره‌های فک را پر کرده و با پیشانی پهن تعادل می‌سازد.",
      diamond: "فک باریک را از اطراف پهن‌تر و پرتر جلوه می‌دهد.",
    },
    avoidReason: {
      round: "حجم زیاد در دو طرف گونه صورت گرد را بسیار پهن‌تر نشان می‌دهد.",
      triangle: "پهنای فک را به‌شدت برجسته می‌کند.",
      square: "زاویه‌های کناری را بیش از اندازه حجیم و سنگین می‌سازد.",
    },
  },
];

export function getBeardMatchScore(item: BeardStyleCatalogItem, shape: FaceShapeId): number {
  if (item.bestFor.includes(shape)) {
    // Deterministic slight nuance based on index position inside bestFor
    const idx = item.bestFor.indexOf(shape);
    return Math.max(88, 96 - idx * 2);
  }
  if (item.goodFor.includes(shape)) {
    const idx = item.goodFor.indexOf(shape);
    return Math.max(76, 84 - idx * 3);
  }
  if (item.avoidFor.includes(shape)) {
    return 48;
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
