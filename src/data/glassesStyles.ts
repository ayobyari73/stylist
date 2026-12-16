import { FaceShapeId, GlassesFrameKey } from "../types/face";

export type GlassesUsageFilter = "optical" | "sun" | "both";

export interface GlassesFrameCatalogItem {
  key: GlassesFrameKey;
  nameFa: string;
  usage: GlassesUsageFilter;
  usageLabelFa: string;
  thicknessLabelFa: string;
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
    nameFa: "فریم مستطیلی و زاویه‌دار (Rectangular)",
    usage: "both",
    usageLabelFa: "طبی و آفتابی",
    thicknessLabelFa: "ضخامت متوسط",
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
    key: "wayfarer",
    nameFa: "فریم ویفرر کلاسیک (Wayfarer)",
    usage: "both",
    usageLabelFa: "طبی و آفتابی",
    thicknessLabelFa: "ضخامت متوسط تا پر",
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
    key: "round_classic",
    nameFa: "فریم گرد کلاسیک (Round)",
    usage: "both",
    usageLabelFa: "طبی و آفتابی",
    thicknessLabelFa: "ظریف تا متوسط",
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
    key: "browline",
    nameFa: "فریم کلاب‌مستر / نیم‌فریم بالا (Browline)",
    usage: "both",
    usageLabelFa: "طبی و آفتابی",
    thicknessLabelFa: "بالا ضخیم · پایین ظریف",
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
    key: "aviator",
    nameFa: "فریم خلبانی (Aviator)",
    usage: "sun",
    usageLabelFa: "آفتابی (و طبی ظریف)",
    thicknessLabelFa: "فلزی ظریف",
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
    key: "oval_slim",
    nameFa: "فریم بیضی ظریف (Oval)",
    usage: "optical",
    usageLabelFa: "عمدتاً طبی",
    thicknessLabelFa: "ظریف و سبک",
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
      round: "به دلیل نداشتن گوشه‌های مشخص، تضاد هندسی کافی برای صورت گرد ایجاد نمی‌کند.",
    },
  },
  {
    key: "cat_eye",
    nameFa: "فریم گربه‌ای (Cat-Eye)",
    usage: "both",
    usageLabelFa: "طبی و آفتابی",
    thicknessLabelFa: "متوسط با گوشه بالارونده",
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
    key: "geometric_hex",
    nameFa: "فریم هندسی و شش‌ضلعی (Geometric)",
    usage: "both",
    usageLabelFa: "طبی و آفتابی",
    thicknessLabelFa: "فلزی ظریف یا استات باریک",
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
    nameFa: "فریم مربعی بزرگ (Oversized Square)",
    usage: "sun",
    usageLabelFa: "عمدتاً آفتابی",
    thicknessLabelFa: "متوسط تا ضخیم",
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
    key: "rimless",
    nameFa: "فریم بدون دور / ظریف (Rimless)",
    usage: "optical",
    usageLabelFa: "طبی",
    thicknessLabelFa: "فوق‌العاده ظریف",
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
      round: "به دلیل نبود حاشیه ساختاری، زاویه و تعریف هندسی به صورت گرد اضافه نمی‌کند.",
    },
  },
];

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
