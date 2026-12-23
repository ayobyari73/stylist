import { FaceShapeId, GlassesFrameKey } from "../types/face";

export type GlassesUsageFilter = "optical" | "sun" | "both";
export type GlassesWeightFilter = "minimal" | "medium" | "bold";
export type GlassesWidthFilter = "narrow" | "medium" | "wide";

export interface GlassesFrameCatalogItem {
  key: GlassesFrameKey;
  nameFa: string;
  englishName: string;
  usage: GlassesUsageFilter;
  usageLabelFa: string;
  frameWeight: GlassesWeightFilter;
  thicknessLabelFa: string;
  recommendedWidths: GlassesWidthFilter[];
  widthLabelFa: string;
  styleVibeFa: string;
  lensWidthMm: string;
  bridgeMm: string;
  templeMm: string;
  bestFor: FaceShapeId[];
  goodFor: FaceShapeId[];
  avoidFor: FaceShapeId[];
  lensSizeGuide: string;
  bridgeAndFitTip: string;
  materialAndColorTip: string;
  description: string;
  shapeBenefit: Partial<Record<FaceShapeId, string>>;
  avoidReason?: Partial<Record<FaceShapeId, string>>;
}

export const GLASSES_FRAMES: GlassesFrameCatalogItem[] = [
  {
    key: "rectangular",
    nameFa: "فریم مستطیلی و زاویه‌دار",
    englishName: "Rectangular",
    usage: "both",
    usageLabelFa: "طبی و آفتابی",
    frameWeight: "medium",
    thicknessLabelFa: "ضخامت متوسط",
    recommendedWidths: ["medium", "wide"],
    widthLabelFa: "متوسط تا پهن",
    styleVibeFa: "رسمی و ساختارمند",
    lensWidthMm: "۵۲–۵۵ میلی‌متر",
    bridgeMm: "۱۶–۱۸ میلی‌متر",
    templeMm: "۱۴۰–۱۴۵ میلی‌متر",
    bestFor: ["round", "oval"],
    goodFor: ["heart", "triangle"],
    avoidFor: ["square", "oblong"],
    lensSizeGuide: "عرض عدسی ۵۲ تا ۵۵ میلی‌متر · ارتفاع کم تا متوسط",
    bridgeAndFitTip: "پل بینی متناسب با خط ابرو؛ عرض کل فریم دقیقاً هم‌عرض گونه‌ها باشد.",
    materialAndColorTip: "کائوچویی تیره (مشکی مات، لاک‌پشتی، سرمه‌ای) یا فلزی تیتانیومی برای ایجاد ساختار واضح.",
    description:
      "فریم مستطیلی با خطوط افقی صاف و گوشه‌های تعریف‌شده که به صورت ساختار و کشیدگی افقی می‌دهد.",
    shapeBenefit: {
      round: "بهترین انتخاب برای شکستن انحنای صورت گرد؛ زوایای صاف آن چهره را لاغرتر و کشیده‌تر نشان می‌دهد.",
      oval: "به‌راحتی با تقارن صورت بیضی هماهنگ می‌شود و جلوه‌ای رسمی و حرفه‌ای می‌سازد.",
      heart: "مدل‌های با حاشیه ظریف‌تر، عرض پیشانی را بدون سنگینی اضافه متعادل می‌کنند.",
      triangle: "در صورت انتخاب بخش بالایی کمی پررنگ‌تر، نگاه را به سمت بالای چهره هدایت می‌کند.",
    },
    avoidReason: {
      square: "تکرار زوایای تیز و خطوط افقی، سفتی و عرض فک مربعی را تشدید می‌کند.",
      oblong: "فریم‌های مستطیلی خیلی باریک و کم‌ارتفاع، کشیدگی عمودی صورت مستطیلی را بیشتر نمایان می‌کنند.",
    },
  },
  {
    key: "half_rim_rect",
    nameFa: "نیم‌فریم مستطیلی (آبرویی ظریف)",
    englishName: "Half-Rim / Semi-Rimless",
    usage: "optical",
    usageLabelFa: "طبی",
    frameWeight: "minimal",
    thicknessLabelFa: "ظریف و سبک",
    recommendedWidths: ["medium", "wide"],
    widthLabelFa: "متوسط تا پهن",
    styleVibeFa: "اداری و مدرن",
    lensWidthMm: "۵۱–۵۴ میلی‌متر",
    bridgeMm: "۱۷–۱۹ میلی‌متر",
    templeMm: "۱۴۰–۱۴۵ میلی‌متر",
    bestFor: ["round", "triangle", "oval"],
    goodFor: ["heart", "diamond"],
    avoidFor: ["square"],
    lensSizeGuide: "عرض عدسی ۵۱ تا ۵۴ میلی‌متر · لبه پایینی باز با نخ نایلونی",
    bridgeAndFitTip: "بخش بالایی مستقیم باید زیر خط ابرو بنشیند و وزن سبک آن برای کار طولانی‌مدت عالی است.",
    materialAndColorTip: "تیتانیوم یا استیل مشکی، دودی و سرمه‌ای مات.",
    description:
      "فریم طبی بسیار سبک با حاشیه مشخص در بالا و پایینِ بدون قاب که نگاه را به نیمه بالایی چهره می‌کشاند و گونه‌ها را باز نگه می‌دارد.",
    shapeBenefit: {
      round: "لبه افقی بالایی ساختار می‌دهد بدون آنکه پایین صورت را سنگین یا کوتاه کند.",
      triangle: "خط بالایی قوی‌تر تعادل فوق‌العاده‌ای با خط فک پهن می‌سازد.",
      oval: "حالتی حرفه‌ای، آرام و بی‌آلایش روی صورت بیضی ایجاد می‌کند.",
    },
    avoidReason: {
      square: "زاویه تیز لبه بالا ممکن است با فک مربعی هم‌جهت و سخت به نظر برسد.",
    },
  },
  {
    key: "wayfarer",
    nameFa: "فریم ویفرر کلاسیک",
    englishName: "Wayfarer",
    usage: "both",
    usageLabelFa: "طبی و آفتابی",
    frameWeight: "medium",
    thicknessLabelFa: "ضخامت متوسط تا پر",
    recommendedWidths: ["medium", "wide"],
    widthLabelFa: "متوسط تا پهن",
    styleVibeFa: "کلاسیک و روزمره",
    lensWidthMm: "۵۰–۵۴ میلی‌متر",
    bridgeMm: "۱۸–۲۲ میلی‌متر",
    templeMm: "۱۴۵ میلی‌متر",
    bestFor: ["oval", "round", "oblong"],
    goodFor: ["triangle", "diamond"],
    avoidFor: ["square"],
    lensSizeGuide: "عرض عدسی ۵۰ تا ۵۴ میلی‌متر · ارتفاع عدسی متوسط",
    bridgeAndFitTip: "بالای فریم کمی از شقیقه پهن‌تر است و پل کلیدی (Keyhole) روی بینی می‌نشیند.",
    materialAndColorTip: "استات مشکی، هاوانا (قهوه‌ای رگه‌دار) یا شفاف دودی.",
    description:
      "فریم ذوزنقه‌ای کلاسیک که بخش بالایی آن اندکی عریض‌تر از پایین است و با اکثر استایل‌های روزمره و رسمی هماهنگ می‌شود.",
    shapeBenefit: {
      oval: "توازن بی‌نقصی با ابعاد استاندارد صورت بیضی برقرار می‌کند.",
      round: "گوشه‌های بالایی کمی کشیده به سمت بیرون، ساختار و زاویه طبیعی به صورت گرد می‌دهد.",
      oblong: "ارتفاع مناسب عدسی و عرض بالای فریم، طول عمودی صورت کشیده را می‌شکند.",
      triangle: "تأکید بصری روی بخش بالایی صورت، پهنای خط فک را متعادل می‌کند.",
    },
    avoidReason: {
      square: "مدل‌های خیلی ضخیم و زاویه‌دار آن می‌توانند با فک مربعی رقابت کنند (بهتر است لبه‌های گردتر انتخاب شود).",
    },
  },
  {
    key: "d_frame",
    nameFa: "فریم D-Frame ضخیم",
    englishName: "D-Frame / Bold Acetate",
    usage: "both",
    usageLabelFa: "طبی و آفتابی",
    frameWeight: "bold",
    thicknessLabelFa: "کائوچوی ضخیم",
    recommendedWidths: ["medium", "wide"],
    widthLabelFa: "متوسط تا پهن",
    styleVibeFa: "مدرن و جسور",
    lensWidthMm: "۵۱–۵۴ میلی‌متر",
    bridgeMm: "۱۹–۲۱ میلی‌متر",
    templeMm: "۱۴۵ میلی‌متر",
    bestFor: ["round", "oval", "oblong"],
    goodFor: ["triangle"],
    avoidFor: ["heart", "square"],
    lensSizeGuide: "عرض عدسی ۵۱ تا ۵۴ میلی‌متر · بالای صاف و پایین کمی گرد",
    bridgeAndFitTip: "بالای صاف فریم کنتراست بالایی می‌سازد؛ روی پل بینی متوسط تا پهن عالی می‌نشیند.",
    materialAndColorTip: "استات سنگین مشکی، سبز زیتونی تیره، کهربایی یا شفاف عسلی.",
    description:
      "مدل مدرن با خط ابروی کاملاً صاف و پایین گرد مانند حرف D برعکس؛ مناسب برای ساختن یک امضای بصری قدرتمند.",
    shapeBenefit: {
      round: "خط صاف بالا همراه با انحنای کنترل‌شده پایین، صورت گرد را خوش‌تراش نشان می‌دهد.",
      oblong: "ضخامت کائوچویی و ارتفاع عدسی، کشیدگی عمودی صورت را متعادل می‌کند.",
      oval: "استایل معاصر و معماری‌گونه جذابی روی صورت بیضی ایجاد می‌کند.",
    },
    avoidReason: {
      heart: "سنگینی بالای فریم پهنای پیشانی صورت قلبی را بیش از حد افزایش می‌دهد.",
      square: "لبه‌های ضخیم و صاف بالای چشم ممکن است چهره را سخت و سنگین نشان دهند.",
    },
  },
  {
    key: "horn_rimmed",
    nameFa: "فریم هورن‌ریمد (کائوچویی پهن)",
    englishName: "Horn-Rimmed",
    usage: "optical",
    usageLabelFa: "عمدتاً طبی",
    frameWeight: "bold",
    thicknessLabelFa: "ضخیم با لبه گرد",
    recommendedWidths: ["narrow", "medium"],
    widthLabelFa: "باریک تا متوسط",
    styleVibeFa: "آکادمیک و وینتیج",
    lensWidthMm: "۴۸–۵۱ میلی‌متر",
    bridgeMm: "۱۸–۲۰ میلی‌متر",
    templeMm: "۱۴۰–۱۴۵ میلی‌متر",
    bestFor: ["oval", "triangle", "diamond"],
    goodFor: ["round"],
    avoidFor: ["heart", "square"],
    lensSizeGuide: "عرض عدسی ۴۸ تا ۵۱ میلی‌متر · عدسی گرد-مربعی با بالا ضخیم‌تر",
    bridgeAndFitTip: "برای صورت‌های باریک تا متوسط بسیار شیک است؛ دقت کنید گوشه فریم روی شقیقه فشار نیاورد.",
    materialAndColorTip: "استات لاک‌پشتی کلاسیک، مشکی یا قهوه‌ای تیره.",
    description:
      "طراحی شاخص با فریم نسبتاً ضخیم که به بخش بالایی چشم و ابرو تاکید می‌دهد و برای استایل‌های کلاسیک و کتابخوانی محبوب است.",
    shapeBenefit: {
      triangle: "وزن بصری در نیمه بالایی صورت، تعادل عالی با فک پهن می‌سازد.",
      diamond: "به پیشانی باریک صورت لوزی عرض بصری اضافه می‌کند.",
      oval: "با تناسب متعادل صورت بیضی جلوه‌ای هوشمندانه و اصیل دارد.",
    },
    avoidReason: {
      heart: "حجم بالا در خط ابرو پیشانی پهن را برجسته‌تر می‌کند.",
      square: "خطوط ضخیم و برجسته می‌توانند زوایای فک مربعی را دوچندان نشان دهند.",
    },
  },
  {
    key: "browline",
    nameFa: "فریم کلاب‌مستر / نیم‌فریم بالا",
    englishName: "Browline / Clubmaster",
    usage: "both",
    usageLabelFa: "طبی و آفتابی",
    frameWeight: "medium",
    thicknessLabelFa: "بالا ضخیم · پایین ظریف",
    recommendedWidths: ["narrow", "medium", "wide"],
    widthLabelFa: "همه عرض‌ها",
    styleVibeFa: "کلاسیک و باوقار",
    lensWidthMm: "۴۹–۵۲ میلی‌متر",
    bridgeMm: "۱۹–۲۱ میلی‌متر",
    templeMm: "۱۴۰–۱۴۵ میلی‌متر",
    bestFor: ["triangle", "diamond", "oval", "round"],
    goodFor: ["oblong"],
    avoidFor: ["heart"],
    lensSizeGuide: "عرض عدسی ۴۹ تا ۵۲ میلی‌متر · تمرکز بصری روی خط ابرو",
    bridgeAndFitTip: "لبه بالایی فریم باید دقیقاً منطبق با قوس طبیعی ابروها باشد (نه بالاتر از ابرو).",
    materialAndColorTip: "ترکیب کائوچوی تیره در بالا با فریم فلزی طلایی یا نقره‌ای در پایین.",
    description:
      "طراحی شاخص با لبه بالایی پررنگ و نیمه پایینی فلزی ظریف که عرض بصری ناحیه پیشانی و چشم‌ها را تقویت می‌کند.",
    shapeBenefit: {
      triangle: "بهترین انتخاب علمی برای صورت مثلثی؛ سنگینی بخش بالایی، پهنای خط فک را کاملاً متعادل می‌کند.",
      diamond: "به پیشانی باریک‌تر جلوه و عرض بیشتری می‌دهد و با گونه‌های بلند هماهنگی عالی دارد.",
      round: "خط افقی مشخص در بالای چشم‌ها به چهره گرد ساختار و تمرکز می‌دهد.",
      oval: "استایلی کلاسیک و دقیق می‌سازد که با تناسبات بیضی کاملاً هم‌خوانی دارد.",
    },
    avoidReason: {
      heart: "تأکید و ضخامت زیاد روی خط ابرو، پیشانی پهن صورت قلبی را بیش از حد برجسته می‌کند.",
    },
  },
  {
    key: "club_round",
    nameFa: "فریم کلاب‌راند (نیم‌فریم گرد)",
    englishName: "Clubround",
    usage: "both",
    usageLabelFa: "طبی و آفتابی",
    frameWeight: "medium",
    thicknessLabelFa: "بالا کائوچو · پایین فلزی گرد",
    recommendedWidths: ["narrow", "medium"],
    widthLabelFa: "باریک تا متوسط",
    styleVibeFa: "هنری و مدرن",
    lensWidthMm: "۴۹–۵۱ میلی‌متر",
    bridgeMm: "۱۹ میلی‌متر",
    templeMm: "۱۴۵ میلی‌متر",
    bestFor: ["square", "diamond", "triangle", "oval"],
    goodFor: ["oblong"],
    avoidFor: ["round", "heart"],
    lensSizeGuide: "عرض عدسی ۴۹ تا ۵۱ میلی‌متر · قوس نرم پایینی همراه ابروی کائوچویی",
    bridgeAndFitTip: "انحنای پایینی از برخورد با گونه جلوگیری می‌کند و برای استایل‌های شهری بسیار منعطف است.",
    materialAndColorTip: "ترکیب استات قهوه‌ای رگه‌دار یا مشکی با پل طلایی یا برنزی.",
    description:
      "ترکیب هوشمندانه ابروی کلاب‌مستر با عدسی گرد؛ هم‌زمان ساختار بالا را دارد و تیزی فک را نرم می‌کند.",
    shapeBenefit: {
      square: "گردی پایین عدسی، زاویه فک را لطیف کرده و ابروی بالا تقارن می‌سازد.",
      triangle: "تاکید بالا عرض پیشانی را جبران کرده و پایین سبک آن فک را برجسته نمی‌کند.",
      diamond: "بسیار زیبا با گونه‌های بلند و پیشانی باریک هماهنگ می‌شود.",
    },
    avoidReason: {
      round: "گردی پایین عدسی می‌تواند انحنای صورت گرد را تکرار کند.",
      heart: "لبه پررنگ بالا ممکن است پیشانی پهن را برجسته‌تر نشان دهد.",
    },
  },
  {
    key: "aviator",
    nameFa: "فریم خلبانی",
    englishName: "Aviator",
    usage: "sun",
    usageLabelFa: "آفتابی (و طبی ظریف)",
    frameWeight: "minimal",
    thicknessLabelFa: "فلزی ظریف",
    recommendedWidths: ["medium", "wide"],
    widthLabelFa: "متوسط تا پهن",
    styleVibeFa: "کلاسیک و آزاد",
    lensWidthMm: "۵۵–۵۸ میلی‌متر",
    bridgeMm: "۱۴–۱۶ میلی‌متر",
    templeMm: "۱۳۵–۱۴۵ میلی‌متر",
    bestFor: ["square", "heart", "oval", "oblong"],
    goodFor: ["triangle"],
    avoidFor: ["round"],
    lensSizeGuide: "عرض عدسی ۵۵ تا ۵۸ میلی‌متر · شکل اشکی با دو پل",
    bridgeAndFitTip: "لبه پایینی عدسی هنگام لبخند نباید به گونه‌ها برخورد کند.",
    materialAndColorTip: "فلز سبک طلایی، دودی یا نقره‌ای با عدسی سبز، قهوه‌ای یا دودی گرادیان.",
    description:
      "طراحی اشکی کلاسیک با دو پل باریک روی بینی که نیمه پایینی صورت را لطیف کرده و پوشش نوری بالایی دارد.",
    shapeBenefit: {
      square: "انحنای اشکی پایین عدسی، زاویه تیز فک مربعی را نرم و متعادل می‌کند.",
      heart: "بخش پایینی عریض‌تر عدسی، تعادل بصری زیبایی با چانه باریک ایجاد می‌کند.",
      oblong: "ارتفاع زیاد عدسی و دو پل افقی، کشیدگی عمودی صورت مستطیلی را به بهترین شکل می‌شکند.",
      oval: "به‌طور طبیعی با هندسه متوازن چهره بیضی می‌نشیند.",
    },
    avoidReason: {
      round: "اگر اندازه آن بیش از حد بزرگ و منحنی باشد می‌تواند حالت گردی گونه‌ها را بیشتر نشان دهد.",
    },
  },
  {
    key: "navigator",
    nameFa: "فریم ناویگیتور (خلبانی مربعی)",
    englishName: "Navigator",
    usage: "both",
    usageLabelFa: "طبی و آفتابی",
    frameWeight: "minimal",
    thicknessLabelFa: "فلزی ظریف با دو پل",
    recommendedWidths: ["medium", "wide"],
    widthLabelFa: "متوسط تا پهن",
    styleVibeFa: "رترو و جذاب",
    lensWidthMm: "۵۴–۵۷ میلی‌متر",
    bridgeMm: "۱۵–۱۷ میلی‌متر",
    templeMm: "۱۴۰–۱۴۵ میلی‌متر",
    bestFor: ["round", "oval", "oblong"],
    goodFor: ["heart", "diamond"],
    avoidFor: ["square"],
    lensSizeGuide: "عرض عدسی ۵۴ تا ۵۷ میلی‌متر · نسخه زاویه‌دارتر از خلبانی با ارتفاع خوب",
    bridgeAndFitTip: "دو پل افقی روی بینی باعث کوتاه‌تر به نظر رسیدن صورت کشیده و تعریف صورت گرد می‌شود.",
    materialAndColorTip: "طلایی مات، نقره‌ای یا دودی با عدسی عسلی، سبز یا دودی.",
    description:
      "نسخه مدرن و ساختاریافته خلبانی که به‌جای انتهای اشکی گرد، خطوط مربعی نرم دارد و برای اکثر صورت‌ها بسیار خوش‌فرم است.",
    shapeBenefit: {
      round: "برخلاف خلبانی گرد، زوایای ملایم ناویگیتور به صورت گرد ساختار و تعریف می‌دهد.",
      oblong: "ارتفاع عدسی و پل دوبل عمق و عرض دلپذیری به صورت کشیده اضافه می‌کنند.",
      oval: "ترکیب ایده‌آلی از ظرافت فلزی و خط هندسی روی صورت بیضی است.",
    },
    avoidReason: {
      square: "خطوط مربعی صاف آن با زاویه فک مربعی رقابت می‌کند.",
    },
  },
  {
    key: "round_classic",
    nameFa: "فریم گرد کلاسیک",
    englishName: "Classic Round",
    usage: "both",
    usageLabelFa: "طبی و آفتابی",
    frameWeight: "minimal",
    thicknessLabelFa: "ظریف تا متوسط",
    recommendedWidths: ["narrow", "medium"],
    widthLabelFa: "باریک تا متوسط",
    styleVibeFa: "مینیمال و هنری",
    lensWidthMm: "۴۷–۵۱ میلی‌متر",
    bridgeMm: "۱۹–۲۲ میلی‌متر",
    templeMm: "۱۴۰–۱۴۵ میلی‌متر",
    bestFor: ["square", "diamond", "heart"],
    goodFor: ["oval", "oblong"],
    avoidFor: ["round"],
    lensSizeGuide: "عرض عدسی ۴۷ تا ۵۱ میلی‌متر · عدسی کاملاً دایره‌ای",
    bridgeAndFitTip: "فریم نباید روی گونه‌ها بنشیند؛ پد بینی قابل تنظیم برای فاصله بهتر توصیه می‌شود.",
    materialAndColorTip: "فلزی ظریف (طلایی شامپاینی، نقره‌ای، برنزی) یا استات شفاف و عسلی.",
    description:
      "خطوط منحنی کامل و لطیف که زوایای تیز استخوان فک و گونه‌های برجسته را به‌زیبایی نرم می‌کند.",
    shapeBenefit: {
      square: "بهترین تضاد بصری برای صورت مربعی؛ قوس نرم عدسی، تیزی زاویه فک را متعادل و چهره را متناسب‌تر می‌کند.",
      diamond: "برجستگی گونه‌های زاویه‌دار را ملایم کرده و هماهنگی جذابی با پیشانی باریک می‌سازد.",
      heart: "با لبه‌های نرم و بدون سنگینی بالا، تعادل عالی بین پیشانی پهن و چانه ظریف ایجاد می‌کند.",
      oval: "برای صورت‌های بیضی بسیار شیک و مدرن است؛ کافی است عرض آن از گونه‌ها کمتر نباشد.",
    },
    avoidReason: {
      round: "انحنای دایره‌ای فریم، گردی صورت را دوچندان نشان می‌دهد و از وضوح خطوط چهره می‌کاهد.",
    },
  },
  {
    key: "panto",
    nameFa: "فریم پانتو (گرد بالاتخت)",
    englishName: "Panto / Crown Panto",
    usage: "both",
    usageLabelFa: "طبی و آفتابی",
    frameWeight: "medium",
    thicknessLabelFa: "متوسط با پل کلیدی",
    recommendedWidths: ["narrow", "medium"],
    widthLabelFa: "باریک تا متوسط",
    styleVibeFa: "اروپایی و جاودانه",
    lensWidthMm: "۴۸–۵۱ میلی‌متر",
    bridgeMm: "۲۰–۲۲ میلی‌متر",
    templeMm: "۱۴۵ میلی‌متر",
    bestFor: ["square", "oval", "heart", "diamond"],
    goodFor: ["oblong"],
    avoidFor: ["round"],
    lensSizeGuide: "عرض عدسی ۴۸ تا ۵۱ میلی‌متر · بالای کمی تخت و پایین منحنی",
    bridgeAndFitTip: "پل کلیدی روی بینی برای بینی‌های با عرض متوسط بسیار راحت است.",
    materialAndColorTip: "استات عسلی، شامپاینی شفاف، لاک‌پشتی یا سبز زیتونی.",
    description:
      "یکی از پرطرفدارترین فرم‌های اپتومتری کلاسیک؛ در بالا اندکی تخت و ساختارمند است و در پایین انحنای نرم و راحتی دارد.",
    shapeBenefit: {
      square: "قوس پایینی نرم، زاویه فک مربعی را متعادل کرده و حالتی بسیار شیک می‌سازد.",
      heart: "تعادل نرمی میان پیشانی پهن و چانه باریک برقرار می‌کند.",
      diamond: "به‌آسانی روی گونه‌های برجسته می‌نشیند بدون آنکه پهنا اضافه کند.",
    },
    avoidReason: {
      round: "به‌دلیل انحنای زیاد پایین، ممکن است با گردی گونه‌ها تداخل ایجاد کند.",
    },
  },
  {
    key: "oval_slim",
    nameFa: "فریم بیضی ظریف",
    englishName: "Slim Oval",
    usage: "optical",
    usageLabelFa: "عمدتاً طبی",
    frameWeight: "minimal",
    thicknessLabelFa: "ظریف و سبک",
    recommendedWidths: ["narrow", "medium"],
    widthLabelFa: "باریک تا متوسط",
    styleVibeFa: "مینیمال و نرم",
    lensWidthMm: "۴۹–۵۲ میلی‌متر",
    bridgeMm: "۱۷–۱۹ میلی‌متر",
    templeMm: "۱۴۰ میلی‌متر",
    bestFor: ["square", "diamond", "heart"],
    goodFor: ["oval", "triangle"],
    avoidFor: ["round"],
    lensSizeGuide: "عرض عدسی ۴۹ تا ۵۲ میلی‌متر · نسبت طول به ارتفاع متعادل",
    bridgeAndFitTip: "بسیار سبک برای استفاده طولانی‌مدت روزانه؛ دسته‌ها نباید شقیقه را فشار دهند.",
    materialAndColorTip: "تیتانیوم نازک، استیل مات یا استات روشن و نیمه‌شفاف.",
    description:
      "فریمی ملایم، سبک و بی‌ادعا با قوس‌های نرم که بدون شلوغ کردن چهره، زوایای تیز را متعادل می‌کند.",
    shapeBenefit: {
      square: "نرمی قوس‌های بیضی، استخوان‌بندی قوی فک و پیشانی مربعی را لطیف‌تر می‌سازد.",
      diamond: "بدون افزودن عرض به گونه‌ها، خطوط تیز شقیقه و چانه را هماهنگ می‌کند.",
      heart: "حجم پایینی چهره را سنگین نمی‌کند و با ظرافت چانه هم‌خوانی دارد.",
    },
    avoidReason: {
      round: "به‌دلیل نداشتن گوشه‌های مشخص، تضاد هندسی کافی برای صورت گرد ایجاد نمی‌کند.",
    },
  },
  {
    key: "cat_eye",
    nameFa: "فریم گربه‌ای",
    englishName: "Cat-Eye",
    usage: "both",
    usageLabelFa: "طبی و آفتابی",
    frameWeight: "medium",
    thicknessLabelFa: "متوسط با گوشه بالارونده",
    recommendedWidths: ["narrow", "medium"],
    widthLabelFa: "باریک تا متوسط",
    styleVibeFa: "ظریف و لیفت‌کننده",
    lensWidthMm: "۵۰–۵۳ میلی‌متر",
    bridgeMm: "۱۶–۱۸ میلی‌متر",
    templeMm: "۱۴۰ میلی‌متر",
    bestFor: ["diamond", "triangle", "round", "square"],
    goodFor: ["oval"],
    avoidFor: ["heart"],
    lensSizeGuide: "عرض عدسی ۵۰ تا ۵۳ میلی‌متر · گوشه‌های بالایی کشیده به بیرون",
    bridgeAndFitTip: "قوس بالایی باید دنباله‌رو جهت طبیعی دم ابرو باشد تا حالت لیفت طبیعی ایجاد کند.",
    materialAndColorTip: "استات لاک‌پشتی، زرشکی عمیق، مشکی براق یا ترکیب فلز و کائوچو.",
    description:
      "گوشه‌های بیرونی بالارونده که توجه را به سمت چشم‌ها و بخش بالایی صورت می‌کشاند و حالت لیفت بصری ایجاد می‌کند.",
    shapeBenefit: {
      diamond: "زیبایی گونه‌های برجسته را تکمیل کرده و به پیشانی باریک‌تر کشیدگی افقی می‌دهد.",
      triangle: "عرض بصری بخش بالایی صورت را افزایش داده و خط فک پهن را کاملاً متعادل می‌کند.",
      round: "گوشه‌های بالارونده و تیز، چهره گرد را کشیده‌تر و خوش‌تراش‌تر جلوه می‌دهد.",
      square: "خطوط نرم و زاویه مورب آن، خط فک صاف مربعی را لطیف‌تر نشان می‌دهد.",
    },
    avoidReason: {
      heart: "مدل‌های خیلی پهن و تیز در بالا می‌توانند پهنای پیشانی صورت قلبی را بیش از حد افزایش دهند.",
    },
  },
  {
    key: "butterfly",
    nameFa: "فریم پروانه‌ای (بترفلای)",
    englishName: "Butterfly",
    usage: "sun",
    usageLabelFa: "عمدتاً آفتابی",
    frameWeight: "bold",
    thicknessLabelFa: "متوسط تا بزرگ",
    recommendedWidths: ["medium", "wide"],
    widthLabelFa: "متوسط تا پهن",
    styleVibeFa: "لوکس و مجلسی",
    lensWidthMm: "۵۴–۵۷ میلی‌متر",
    bridgeMm: "۱۶–۱۸ میلی‌متر",
    templeMm: "۱۴۰ میلی‌متر",
    bestFor: ["square", "triangle", "diamond", "oval"],
    goodFor: ["oblong"],
    avoidFor: ["round", "heart"],
    lensSizeGuide: "عرض عدسی ۵۴ تا ۵۷ میلی‌متر · گوشه‌های بیرونی باز و کشیده",
    bridgeAndFitTip: "پشتیبانی کامل روی بینی و فاصله استاندارد از گونه برای جلوگیری از خط افتادن هنگام خنده.",
    materialAndColorTip: "استات لاک‌پشتی، قهوه‌ای گرادیان، مشکی براق یا ترکیب طلایی.",
    description:
      "فریم با عدسی‌های باز شبیه بال پروانه که بخش بالایی صورت و خط چشم‌ها را برجسته کرده و پوشش آفتابی فوق‌العاده‌ای می‌دهد.",
    shapeBenefit: {
      square: "انحنای سیال بیرون فریم، گوشه‌های سخت فک را لطیف‌تر نشان می‌دهد.",
      triangle: "عرض بخش بالایی چهره را افزایش داده و فک را ظریف‌تر جلوه می‌دهد.",
      diamond: "در امتداد گونه‌ها می‌نشیند و تعادل جذابی با پیشانی باریک می‌سازد.",
    },
    avoidReason: {
      round: "به‌دلیل پهن و منحنی بودن می‌تواند حجم صورت گرد را بیشتر کند.",
      heart: "بالا بودن عرض بیرونی، پیشانی پهن را برجسته‌تر نشان می‌دهد.",
    },
  },
  {
    key: "geometric_hex",
    nameFa: "فریم هندسی و شش‌ضلعی",
    englishName: "Hexagonal / Geometric",
    usage: "both",
    usageLabelFa: "طبی و آفتابی",
    frameWeight: "minimal",
    thicknessLabelFa: "فلزی ظریف یا استات باریک",
    recommendedWidths: ["narrow", "medium"],
    widthLabelFa: "باریک تا متوسط",
    styleVibeFa: "مدرن و خاص",
    lensWidthMm: "۵۰–۵۳ میلی‌متر",
    bridgeMm: "۱۹–۲۱ میلی‌متر",
    templeMm: "۱۴۵ میلی‌متر",
    bestFor: ["round", "oval", "heart"],
    goodFor: ["oblong", "diamond"],
    avoidFor: ["square"],
    lensSizeGuide: "عرض عدسی ۵۰ تا ۵۳ میلی‌متر · اضلاع ظریف شش‌ضلعی یا هشت‌ضلعی",
    bridgeAndFitTip: "اضلاع ظریف فلزی برای صورت‌های ظریف‌تر و کائوچویی باریک برای صورت‌های پرتر.",
    materialAndColorTip: "طلایی مات، نقره‌ای، مشکی گرافیتی یا برنزی.",
    description:
      "فریم مدرن با اضلاع چندضلعی ظریف که هم لطافت مدل گرد و هم ساختار هندسی مدل زاویه‌دار را هم‌زمان دارد.",
    shapeBenefit: {
      round: "اضلاع شکسته و ظریف آن، انحنای صورت گرد را بدون سنگینی بیش‌ازحد متعادل می‌کند.",
      oval: "شخصیت بصری مدرن و متمایزی به چهره متوازن بیضی می‌دهد.",
      heart: "مدل‌های ظریف فلزی بدون پهن کردن پیشانی، زیبایی خطوط چهره را برجسته می‌کنند.",
    },
    avoidReason: {
      square: "زوایای متعدد در کنار استخوان‌بندی تیز مربعی ممکن است شلوغی هندسی ایجاد کند.",
    },
  },
  {
    key: "oversized_square",
    nameFa: "فریم مربعی بزرگ",
    englishName: "Oversized Square",
    usage: "sun",
    usageLabelFa: "عمدتاً آفتابی",
    frameWeight: "bold",
    thicknessLabelFa: "متوسط تا ضخیم",
    recommendedWidths: ["medium", "wide"],
    widthLabelFa: "متوسط تا پهن",
    styleVibeFa: "مد و تابستانی",
    lensWidthMm: "۵۴–۵۸ میلی‌متر",
    bridgeMm: "۱۷–۱۹ میلی‌متر",
    templeMm: "۱۴۰–۱۴۵ میلی‌متر",
    bestFor: ["oblong", "oval", "round"],
    goodFor: ["triangle"],
    avoidFor: ["square", "diamond"],
    lensSizeGuide: "عرض عدسی ۵۴ تا ۵۸ میلی‌متر · ارتفاع عدسی بلند",
    bridgeAndFitTip: "مطمئن شوید وزن فریم روی پل بینی متعادل است و روی گونه‌ها خط نمی‌اندازد.",
    materialAndColorTip: "استات ضخیم قهوه‌ای عسلی، مشکی یا شیشه‌های رنگی ملایم.",
    description:
      "عدسی‌های با ارتفاع زیاد و عرض کامل که بخش میانی صورت را پوشش داده و تعادل عمودی فوق‌العاده‌ای می‌سازد.",
    shapeBenefit: {
      oblong: "بهترین مدل آفتابی برای صورت کشیده؛ ارتفاع زیاد عدسی، طول عمودی چهره را کاملاً متعادل می‌کند.",
      round: "گوشه‌های مشخص و ساختاریافته، فرم صورت گرد را جمع‌وجورتر و زاویه‌دارتر نشان می‌دهد.",
      oval: "به‌راحتی روی صورت بیضی می‌نشیند و پوشش آفتابی عالی ایجاد می‌کند.",
    },
    avoidReason: {
      square: "ساختار مربعی و بزرگ آن، پهنا و زاویه فک مربعی را بیش از حد برجسته می‌کند.",
      diamond: "اندازه بیش از حد بزرگ ممکن است تعادل ظریف پیشانی و چانه لوزی را بپوشاند.",
    },
  },
  {
    key: "shield_sport",
    nameFa: "فریم ورزشی یک‌تکه (شیلد)",
    englishName: "Shield / Sport Wrap",
    usage: "sun",
    usageLabelFa: "آفتابی و ورزشی",
    frameWeight: "bold",
    thicknessLabelFa: "یک‌تکه و منحنی",
    recommendedWidths: ["medium", "wide"],
    widthLabelFa: "متوسط تا پهن",
    styleVibeFa: "ورزشی و فعال",
    lensWidthMm: "۱۳۲–۱۴۲ میلی‌متر (یک‌تکه)",
    bridgeMm: "پد بینی یکپارچه",
    templeMm: "۱۳۰–۱۴۰ میلی‌متر",
    bestFor: ["oval", "oblong", "round"],
    goodFor: ["square", "heart"],
    avoidFor: ["diamond"],
    lensSizeGuide: "عدسی سراسری منحنی با پوشش UV400 و دسته‌های ضدلغزش",
    bridgeAndFitTip: "برای دویدن، دوچرخه‌سواری و رانندگی؛ باید نزدیک به خط ابرو بنشیند تا باد عبور نکند.",
    materialAndColorTip: "پلی‌کربنات سبک با عدسی پولاریزه دودی، آبی یا آینه‌ای.",
    description:
      "عدسی سراسری یک‌تکه با پوشش جانبی بالا که در کنار کاربری ورزشی، استایل تکنیکال و امروزی دارد.",
    shapeBenefit: {
      oblong: "عرض سراسری و ارتفاع عدسی، کشیدگی صورت را متعادل می‌کند.",
      round: "خط صاف بالایی و عرض جانبی آن زاویه مدرن به چهره می‌دهد.",
      oval: "بسیار محکم و خوش‌فرم روی استخوان‌بندی متوازن بیضی می‌نشیند.",
    },
    avoidReason: {
      diamond: "به‌دلیل پهنای زیاد در اطراف گونه‌ها، تناسب ظریف چانه را بیش از حد کوچک نشان می‌دهد.",
    },
  },
  {
    key: "rimless",
    nameFa: "فریم بدون دور / ظریف",
    englishName: "Rimless",
    usage: "optical",
    usageLabelFa: "طبی",
    frameWeight: "minimal",
    thicknessLabelFa: "فوق‌العاده ظریف",
    recommendedWidths: ["narrow", "medium", "wide"],
    widthLabelFa: "همه عرض‌ها (سفارشی)",
    styleVibeFa: "مینیمال و نامرئی",
    lensWidthMm: "۵۰–۵۳ میلی‌متر",
    bridgeMm: "۱۷–۱۹ میلی‌متر",
    templeMm: "۱۴۰–۱۴۵ میلی‌متر",
    bestFor: ["heart", "diamond", "oval"],
    goodFor: ["square", "oblong"],
    avoidFor: ["round"],
    lensSizeGuide: "عرض عدسی ۵۰ تا ۵۳ میلی‌متر · عدسی تراش‌خورده مطابق فرم چهره",
    bridgeAndFitTip: "سبک‌ترین نوع عینک طبی؛ می‌توان شکل عدسی را بیضی یا مستطیلی ملایم سفارش داد.",
    materialAndColorTip: "دسته و پل تیتانیومی نقره‌ای، طلایی بسیار ملایم یا دودی.",
    description:
      "فریم مینیمال بدون حاشیه دور عدسی که چهره را باز نگه می‌دارد و هیچ سنگینی بصری به پیشانی یا گونه‌ها اضافه نمی‌کند.",
    shapeBenefit: {
      heart: "بسیار ایده‌آل برای صورت قلبی؛ چون به پیشانی پهن حجم اضافه نمی‌کند و تمرکز را روی چشم‌ها نگه می‌دارد.",
      diamond: "زیبایی طبیعی گونه‌های برجسته را بدون ایجاد خطوط اضافی نمایان می‌کند.",
      oval: "حالتی کاملاً طبیعی، مینیمال و حرفه‌ای ایجاد می‌کند.",
    },
    avoidReason: {
      round: "به‌دلیل نبود حاشیه ساختاری، زاویه و تعریف هندسی به صورت گرد اضافه نمی‌کند.",
    },
  },
];

export function getFrameMatchScore(item: GlassesFrameCatalogItem, shape: FaceShapeId): number {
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

export function getFramesForFaceShape(shape: FaceShapeId): {
  recommended: GlassesFrameCatalogItem[];
  avoid: GlassesFrameCatalogItem[];
} {
  const best = GLASSES_FRAMES.filter((f) => f.bestFor.includes(shape));
  const good = GLASSES_FRAMES.filter(
    (f) => !f.bestFor.includes(shape) && f.goodFor.includes(shape)
  );
  const avoid = GLASSES_FRAMES.filter((f) => f.avoidFor.includes(shape));
  return {
    recommended: [...best, ...good],
    avoid,
  };
}
