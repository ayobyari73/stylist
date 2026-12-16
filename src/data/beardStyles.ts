import { BeardStyleKey, FaceShapeId } from "../types/face";

export type BeardLengthCategory = "short" | "medium" | "long";

export interface BeardStyleCatalogItem {
  key: BeardStyleKey;
  nameFa: string;
  lengthCategory: BeardLengthCategory;
  lengthLabelFa: string;
  maintenanceLevel: string;
  bestFor: FaceShapeId[];
  goodFor: FaceShapeId[];
  avoidFor: FaceShapeId[];
  cheeksMm: string;
  chinMm: string;
  cheekLineRule: string;
  neckLineRule: string;
  description: string;
  shapeBenefit: Partial<Record<FaceShapeId, string>>;
  avoidReason?: Partial<Record<FaceShapeId, string>>;
}

export const BEARD_STYLES: BeardStyleCatalogItem[] = [
  {
    key: "short_boxed",
    nameFa: "ریش کوتاه و خط‌دار (Short Boxed)",
    lengthCategory: "short",
    lengthLabelFa: "کوتاه و مرتب",
    maintenanceLevel: "نگهداری متوسط",
    bestFor: ["oval", "round", "diamond", "triangle"],
    goodFor: ["square", "heart"],
    avoidFor: [],
    cheeksMm: "۳ تا ۵ میلی‌متر",
    chinMm: "۶ تا ۸ میلی‌متر",
    cheekLineRule: "خط گونه تمیز و مستقیم با شیب ملایم به سمت گوشه لب",
    neckLineRule: "یک تا یک‌ونیم انگشت بالای سیب آدم با قوس منظم",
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
    key: "heavy_stubble",
    nameFa: "ته‌ریش پر و یکدست (Heavy Stubble)",
    lengthCategory: "short",
    lengthLabelFa: "ته‌ریش",
    maintenanceLevel: "نگهداری آسان",
    bestFor: ["oval", "square", "oblong", "heart"],
    goodFor: ["diamond", "triangle"],
    avoidFor: ["round"],
    cheeksMm: "۳ تا ۴ میلی‌متر",
    chinMm: "۴ تا ۵ میلی‌متر",
    cheekLineRule: "خط گونه طبیعی با تمیزکاری ظریف موهای پراکنده بالا",
    neckLineRule: "یک انگشت بالای سیب آدم و فید نرم به سمت گردن",
    description:
      "ته‌ریش ۱۰ روزه با تراکم منظم که بافت مردانه ایجاد می‌کند بدون آنکه طول یا حجم اضافه‌ای به چانه تحمیل کند.",
    shapeBenefit: {
      oval: "استخوان‌بندی متوازن چهره بیضی را بدون پوشاندن زاویه فک نمایان نگه می‌دارد.",
      square: "زاویه‌های قوی فک مربعی را حفظ می‌کند و در عین حال تیزی بیش‌ازحد آن را لطیف‌تر می‌سازد.",
      oblong: "به صورت کشیده بدون اضافه کردن طول عمودی در چانه، کمی عرض بصری می‌بخشد.",
      heart: "بخش پایینی صورت قلبی را پرتر نشان می‌دهد و تضاد بین پیشانی پهن و چانه ظریف را کم می‌کند.",
    },
    avoidReason: {
      round: "به تنهایی کشیدگی کافی در ناحیه چانه برای لاغرتر نشان دادن صورت گرد ایجاد نمی‌کند.",
    },
  },
  {
    key: "ducktail",
    nameFa: "ریش داک‌تیل زاویه‌دار (Ducktail)",
    lengthCategory: "long",
    lengthLabelFa: "بلند و زاویه‌دار",
    maintenanceLevel: "نگهداری بالا",
    bestFor: ["round", "square"],
    goodFor: ["oval", "diamond"],
    avoidFor: ["oblong", "heart"],
    cheeksMm: "۴ تا ۶ میلی‌متر (فید به سمت بالا)",
    chinMm: "۱۵ تا ۲۵ میلی‌متر (مخروطی)",
    cheekLineRule: "شیب‌دار و کمی زاویه‌دار از شقیقه به سمت گوشه دهان",
    neckLineRule: "تمیز و هم‌راستا با زیر خط استخوان فک",
    description:
      "در قسمت کناره‌ها کوتاه و جمع‌وجور است و به سمت مرکز چانه بلندتر و مخروطی می‌شود تا خط فک را کشیده و تیز جلوه دهد.",
    shapeBenefit: {
      round: "بهترین مدل برای ایجاد کشیدگی عمودی و شکستن حالت گردی در صورت‌های گرد است.",
      square: "چانه پهن و تخت صورت مربعی را کمی کشیده‌تر و متناسب‌تر می‌کند.",
    },
    avoidReason: {
      oblong: "به دلیل بلند بودن چانه، صورت مستطیلی را بیش از اندازه دراز نشان می‌دهد.",
      heart: "چانه ظریف و نوک‌تیز صورت قلبی را بیش از حد تیز و کشیده می‌کند.",
    },
  },
  {
    key: "balbo",
    nameFa: "ریش بالبو (Balbo)",
    lengthCategory: "medium",
    lengthLabelFa: "متوسط بدون خط ریش",
    maintenanceLevel: "نگهداری بالا",
    bestFor: ["round", "diamond", "heart"],
    goodFor: ["square", "oval"],
    avoidFor: ["oblong"],
    cheeksMm: "اصلاح‌شده (بدون اتصال به خط ریش)",
    chinMm: "۸ تا ۱۲ میلی‌متر",
    cheekLineRule: "گونه‌ها کاملاً اصلاح‌شده؛ ریش فقط در امتداد لبه فک و چانه",
    neckLineRule: "کاملاً تمیز درست در زیر لبه فک",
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
    key: "corporate_full",
    nameFa: "ریش کامل مرتب (Corporate Full)",
    lengthCategory: "medium",
    lengthLabelFa: "متوسط و پر",
    maintenanceLevel: "نگهداری متوسط",
    bestFor: ["oval", "oblong", "heart", "diamond"],
    goodFor: ["square"],
    avoidFor: ["triangle"],
    cheeksMm: "۸ تا ۱۲ میلی‌متر",
    chinMm: "۸ تا ۱۲ میلی‌متر (تخت و هم‌تراز)",
    cheekLineRule: "خط گونه طبیعی و بالا برای پر کردن عرض میانه صورت",
    neckLineRule: "یک انگشت بالای سیب آدم با خط منظم",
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
    key: "full_goatee",
    nameFa: "ریش بزی کامل (Circle / Full Goatee)",
    lengthCategory: "short",
    lengthLabelFa: "کوتاه و متمرکز",
    maintenanceLevel: "نگهداری متوسط",
    bestFor: ["square", "round", "triangle"],
    goodFor: ["oval", "diamond"],
    avoidFor: ["oblong", "heart"],
    cheeksMm: "اصلاح‌شده یا ته‌ریش ۱ میلی‌متری",
    chinMm: "۶ تا ۱۰ میلی‌متر",
    cheekLineRule: "گونه‌ها و کناره‌های فک کاملاً تمیز و سبک",
    neckLineRule: "دقیقاً در امتداد زیر چانه بدون گسترش به گردن",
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
    key: "garibaldi",
    nameFa: "ریش گاریبالدی (Garibaldi)",
    lengthCategory: "long",
    lengthLabelFa: "بلند و پهن در پایین",
    maintenanceLevel: "نگهداری متوسط",
    bestFor: ["heart", "oblong", "diamond"],
    goodFor: ["oval"],
    avoidFor: ["round", "triangle"],
    cheeksMm: "۱۲ تا ۱۸ میلی‌متر",
    chinMm: "۱۵ تا ۲۰ میلی‌متر (پایین گرد و پهن)",
    cheekLineRule: "طبیعی و نسبتاً بالا روی گونه‌ها",
    neckLineRule: "فید نرم در زیر گردن با لبه پایینی گرد و پهن",
    description:
      "ریش پرپشت و طبیعی با انتهای گرد و پهن (نه نوک‌تیز) که حجم قابل‌توجهی به بخش پایینی و کناره‌های چهره اضافه می‌کند.",
    shapeBenefit: {
      heart: "چانه ظریف را با پایه‌ای پهن و گرد متعادل کرده و تعادل بصری با پیشانی پهن می‌سازد.",
      oblong: "به جای تیز کردن چانه، با حجم جانبی و انتهای گرد، کشیدگی صورت مستطیلی را مهار می‌کند.",
      diamond: "فک باریک صورت لوزی را به‌صورت چشمگیری پهن‌تر و قدرتمندتر نشان می‌دهد.",
    },
    avoidReason: {
      round: "حجم زیاد در طرفین و انتهای گرد، صورت گرد را پهن‌تر و کوتاه‌تر جلوه می‌دهد.",
      triangle: "حجم پایین صورت را دوچندان کرده و عدم تعادل با پیشانی باریک را تشدید می‌کند.",
    },
  },
  {
    key: "van_dyke",
    nameFa: "ریش ون دایک (Van Dyke)",
    lengthCategory: "medium",
    lengthLabelFa: "متوسط و هنری",
    maintenanceLevel: "نگهداری بالا",
    bestFor: ["round", "square", "triangle"],
    goodFor: ["oval"],
    avoidFor: ["oblong", "heart"],
    cheeksMm: "کاملاً اصلاح‌شده",
    chinMm: "۸ تا ۱۴ میلی‌متر (کمی زاویه‌دار)",
    cheekLineRule: "گونه‌ها و کناره فک کاملاً تمیز؛ سبیل جدا از ریش چانه",
    neckLineRule: "زیر چانه تمیز و متمرکز",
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
    key: "anchor",
    nameFa: "ریش لنگری (Anchor)",
    lengthCategory: "short",
    lengthLabelFa: "کوتاه و گرافیکی",
    maintenanceLevel: "نگهداری بالا",
    bestFor: ["round", "square", "oval"],
    goodFor: ["triangle"],
    avoidFor: ["oblong"],
    cheeksMm: "اصلاح‌شده",
    chinMm: "۵ تا ۸ میلی‌متر",
    cheekLineRule: "خط باریک و ظریف در امتداد استخوان فک به سمت چانه",
    neckLineRule: "دقیقاً زیر لبه فک با تیغ یا خط‌زن تمیز شود",
    description:
      "ریش ظریف در امتداد لبه فک متصل به ریش چانه و یک خط باریک زیر لب پایین همراه با سبیل؛ مشابه شکل لنگر.",
    shapeBenefit: {
      round: "بدون حجم اضافه در لپ‌ها، خط فک واضح و زاویه‌دار طراحی می‌کند.",
      square: "لبه فک مربعی را با جزئیات ظریف و مدرن کمی نرم‌تر و متمرکزتر می‌سازد.",
      oval: "تناسبات چهره بیضی را با ظاهری شیک و دقیق برجسته می‌کند.",
    },
    avoidReason: {
      oblong: "حالت تیز در نوک چانه، طول صورت مستطیلی را بیشتر نشان می‌دهد.",
    },
  },
  {
    key: "verdi",
    nameFa: "ریش وردی (Verdi)",
    lengthCategory: "medium",
    lengthLabelFa: "متوسط با سبیل برجسته",
    maintenanceLevel: "نگهداری بالا",
    bestFor: ["oval", "oblong", "triangle"],
    goodFor: ["diamond", "heart"],
    avoidFor: ["round"],
    cheeksMm: "۸ تا ۱۰ میلی‌متر",
    chinMm: "۱۰ تا ۱۲ میلی‌متر (انتهای گرد)",
    cheekLineRule: "طبیعی و مرتب؛ سبیل پرتر و متمایز از ریش",
    neckLineRule: "یک انگشت بالای سیب آدم با لبه گرد",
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
];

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
