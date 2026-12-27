import { FaceShapeId, HairStyleKey, StylePreference } from "../types/face";

export type HairLengthCategory = "short" | "medium" | "long";
export type HairTextureTag = "straight" | "wavy" | "curly" | "fine" | "thick";

export interface HairStyleCatalogItem {
  key: HairStyleKey;
  nameFa: string;
  englishName: string;
  audience: "male" | "female" | "unisex";
  audienceLabelFa: string;
  lengthCategory: HairLengthCategory;
  lengthLabelFa: string;
  textures: HairTextureTag[];
  texturesLabelFa: string;
  volumeZoneFa: string;
  maintenanceLevel: string;
  maintenanceScore: 1 | 2 | 3;
  stylingProductFa: string;
  barberSpecFa: string;
  bestFor: FaceShapeId[];
  goodFor: FaceShapeId[];
  avoidFor: FaceShapeId[];
  description: string;
  shapeBenefit: Partial<Record<FaceShapeId, string>>;
  avoidReason?: Partial<Record<FaceShapeId, string>>;
}

export const HAIR_STYLES: HairStyleCatalogItem[] = [
  {
    key: "textured_crop",
    nameFa: "تکسچرد کراپ (بافت‌دار کوتاه)",
    englishName: "Textured Crop",
    audience: "male",
    audienceLabelFa: "مردانه",
    lengthCategory: "short",
    lengthLabelFa: "کوتاه",
    textures: ["straight", "wavy", "fine", "thick"],
    texturesLabelFa: "صاف، موج‌دار و کم‌پشت",
    volumeZoneFa: "بافت متعادل جلو و بالا",
    maintenanceLevel: "نگهداری آسان",
    maintenanceScore: 1,
    stylingProductFa: "پودر حجم‌دهنده یا خاک‌رس مات (Clay)",
    barberSpecFa: "بالای سر ۳ تا ۵ سانت با قیچی بافت‌دهنده (پوینت‌کات)؛ کناره‌ها لو یا مید فید مرتب و جلوی سر چتری کوتاه بافت‌دار.",
    bestFor: ["oval", "oblong", "square"],
    goodFor: ["heart", "diamond"],
    avoidFor: ["round"],
    description:
      "مدل مدرن و کم‌دردسر با چتری کوتاه بافت‌دار که پیشانی بلند را متعادل کرده و به موهای کم‌پشت‌تر نیز حجم خوبی می‌دهد.",
    shapeBenefit: {
      oval: "تقارن صورت بیضی را بدون شلوغی اضافه برجسته می‌کند.",
      oblong: "چتری بافت‌دار در جلو، ارتفاع پیشانی را شکسته و صورت کشیده را متعادل می‌کند.",
      square: "بافت طبیعی در بالای سر، تیزی گوشه‌های پیشانی و فک مربعی را لطیف‌تر می‌سازد.",
    },
    avoidReason: {
      round: "چتری افقی روی پیشانی، صورت گرد را کوتاه‌تر و پهن‌تر نشان می‌دهد.",
    },
  },
  {
    key: "buzz_fade",
    nameFa: "بازکات فید (شماره‌دار کلاسیک)",
    englishName: "Buzz Cut Fade",
    audience: "male",
    audienceLabelFa: "مردانه",
    lengthCategory: "short",
    lengthLabelFa: "بسیار کوتاه",
    textures: ["straight", "wavy", "curly", "fine", "thick"],
    texturesLabelFa: "همه جنس‌های مو",
    volumeZoneFa: "یکدست و کم‌حجم",
    maintenanceLevel: "نگهداری بسیار آسان",
    maintenanceScore: 1,
    stylingProductFa: "نیاز ندارد (شامپو و ضدآفتاب کف سر)",
    barberSpecFa: "بالای سر با شانه ۳ تا ۴ (۹ تا ۱۲ میلی‌متر)؛ کناره‌ها تیپر یا فید پوستی نرم و خط‌اندازی طبیعی بدون تیزی اغراق‌شده.",
    bestFor: ["oval", "square"],
    goodFor: ["diamond"],
    avoidFor: ["round", "oblong", "triangle"],
    description:
      "مینیمال‌ترین مدل مو برای نشان دادن ساختار واقعی استخوان جمجمه، گونه و فک؛ به‌شدت خنک و کم‌هزینه.",
    shapeBenefit: {
      oval: "هندسه بی‌نقص چهره بیضی را با اعتمادبه‌نفس بالا نمایش می‌دهد.",
      square: "با فک قوی و مربعی ترکیبی مقتدر و بسیار تمیز می‌سازد.",
    },
    avoidReason: {
      round: "نبود حجم عمودی در بالای سر گردی صورت را بیشتر می‌کند.",
      oblong: "بدون حاشیه کناری، کشیدگی صورت باریک‌تر و واضح‌تر دیده می‌شود.",
      triangle: "کوتاه شدن کنار بالا باعث می‌شود فک پهن بزرگ‌تر به نظر برسد.",
    },
  },
  {
    key: "side_part",
    nameFa: "فرق کج کلاسیک",
    englishName: "Classic Side Part",
    audience: "unisex",
    audienceLabelFa: "مردانه و عمومی",
    lengthCategory: "short",
    lengthLabelFa: "کوتاه تا متوسط",
    textures: ["straight", "wavy", "fine"],
    texturesLabelFa: "صاف و موج‌دار",
    volumeZoneFa: "عدم تقارن کنترل‌شده بالا و کنار",
    maintenanceLevel: "نگهداری متوسط",
    maintenanceScore: 2,
    stylingProductFa: "پوماد مات یا کرم حالت‌دهنده سبک",
    barberSpecFa: "کناره‌ها با قیچی کوتاه و تمیز (تیپر کلاسیک نه فید خیلی بالا)؛ بالای سر ۵ تا ۷ سانت شانه شده به یک سمت.",
    bestFor: ["oval", "round", "square", "triangle"],
    goodFor: ["heart", "diamond", "oblong"],
    avoidFor: [],
    description:
      "یکی از استانداردترین و همه‌پسندترین مدل‌های تاریخ؛ خط مورب فرق کج به‌طور خودکار تعادل و کشیدگی هوشمندانه‌ای به چهره می‌دهد.",
    shapeBenefit: {
      oval: "تقریباً بی‌نقص‌ترین مدل رسمی برای ساختار صورت بیضی.",
      round: "عدم تقارن فرق کج انحنای صورت گرد را شکسته و زاویه بصری می‌سازد.",
      square: "با تیپر نرم کناره‌ها، تیزی زاویه فک را متعادل و رسمی نگه می‌دارد.",
      triangle: "حجم کمی بیشتر در تاج سر به هم‌ترازی پیشانی و فک کمک می‌کند.",
    },
  },
  {
    key: "quiff",
    nameFa: "کویف مدرن (حجم جلو به بالا)",
    englishName: "Modern Quiff",
    audience: "male",
    audienceLabelFa: "مردانه",
    lengthCategory: "medium",
    lengthLabelFa: "متوسط در بالا",
    textures: ["straight", "wavy", "thick"],
    texturesLabelFa: "صاف و موج‌دار پرپشت",
    volumeZoneFa: "ارتفاع مشخص در جلو و تاج سر",
    maintenanceLevel: "نگهداری بالا",
    maintenanceScore: 3,
    stylingProductFa: "سشوار با برس گرد، واکس مات یا خاک‌رس",
    barberSpecFa: "جلوی مو ۷ تا ۱۰ سانت، رو به عقب کوتاه‌تر؛ کناره‌ها مید فید یا تیپر متوسط و فرم‌دهی رو به بالا با باد گرم.",
    bestFor: ["round", "triangle", "oval", "square"],
    goodFor: ["diamond"],
    avoidFor: ["oblong"],
    description:
      "ایجاد حجم طبیعی و کمی نامرتب به سمت بالا در قسمت جلوی سر که طول بصری چهره را بیشتر و خط فک را شارپ‌تر می‌کند.",
    shapeBenefit: {
      round: "ارتفاع بالای سر صورت گرد را به‌صورت چشمگیری کشیده‌تر و لاغرتر نشان می‌دهد.",
      triangle: "با پهن‌تر و پرحجم‌تر نشان دادن بالای سر، عرض فک را کاملاً متعادل می‌کند.",
      oval: "ظاهری مدرن و پرانرژی به چهره متوازن بیضی می‌دهد.",
      square: "تعادل جذابی با خط فک قدرتمند مربعی برقرار می‌کند.",
    },
    avoidReason: {
      oblong: "ارتفاع عمودی زیاد در بالای سر، کشیدگی صورت مستطیلی را تشدید می‌کند.",
    },
  },
  {
    key: "pompadour",
    nameFa: "پومپادور کلاسیک",
    englishName: "Pompadour",
    audience: "male",
    audienceLabelFa: "مردانه",
    lengthCategory: "medium",
    lengthLabelFa: "متوسط رو به بالا",
    textures: ["straight", "wavy", "thick"],
    texturesLabelFa: "موی ضخیم و پرپشت",
    volumeZoneFa: "حجم بلند و یکدست در تاج سر",
    maintenanceLevel: "نگهداری بالا",
    maintenanceScore: 3,
    stylingProductFa: "پوماد نیمه‌مات یا اسپری نگه‌دارنده سبک",
    barberSpecFa: "جلوی سر ۸ تا ۱۱ سانت با حالت منحنی به عقب؛ کناره‌ها کوتاه اما با پیوستگی نرم (اسلیک ساید یا لو فید).",
    bestFor: ["round", "triangle", "square"],
    goodFor: ["oval"],
    avoidFor: ["oblong", "heart"],
    description:
      "مدلی کلاسیک با قوس حجم‌دار رو به بالا و عقب که جلوه‌ای رسمی، قدبلندتر و بسیار منظم ایجاد می‌کند.",
    shapeBenefit: {
      round: "بهترین انتخاب برای افزودن کشیدگی عمودی و ساختار به چهره‌های گرد.",
      triangle: "حجم تاج سر به‌طور کامل با پهنای فک صورت مثلثی برابری می‌کند.",
      square: "انحنای نرم بالا، تضاد زیبایی با فک زاویه‌دار ایجاد می‌کند.",
    },
    avoidReason: {
      oblong: "ارتفاع بلند در بالا صورت کشیده را بسیار دراز جلوه می‌دهد.",
      heart: "سنگینی در بالا بر پهنای پیشانی صورت قلبی می‌افزاید.",
    },
  },
  {
    key: "slick_back",
    nameFa: "موهای شانه به عقب (اسلیک‌بک)",
    englishName: "Slick Back",
    audience: "unisex",
    audienceLabelFa: "مردانه و عمومی",
    lengthCategory: "medium",
    lengthLabelFa: "متوسط",
    textures: ["straight", "wavy", "thick"],
    texturesLabelFa: "صاف و موج‌دار",
    volumeZoneFa: "کم‌حجم و هم‌راستا به سمت عقب",
    maintenanceLevel: "نگهداری متوسط",
    maintenanceScore: 2,
    stylingProductFa: "کرم موی مرطوب یا پوماد با درخشش طبیعی",
    barberSpecFa: "بالای سر ۱۰ تا ۱۴ سانت یکدست رو به عقب؛ کناره‌ها با قیچی مرتب و نزدیک به سر (تیپر متوسط).",
    bestFor: ["oval", "square", "diamond"],
    goodFor: ["round"],
    avoidFor: ["oblong", "heart"],
    description:
      "باز نگه داشتن کامل پیشانی با کشیدن منظم موها به عقب؛ ایده‌آل برای نمایش خطوط ابرو، چشم و استخوان گونه.",
    shapeBenefit: {
      oval: "تقارن صورت بیضی را در رسمی‌ترین و تمیزترین حالت ممکن نشان می‌دهد.",
      square: "هماهنگی کلاسیک و مقتدری با فک زاویه‌دار می‌سازد.",
      diamond: "در صورتی که کناره‌ها بیش از حد چسبیده نباشند، برجستگی گونه‌ها را شیک نمایان می‌کند.",
    },
    avoidReason: {
      oblong: "کنار گذاشتن کامل مو از پیشانی طول عمودی را افزایش می‌دهد.",
      heart: "پهنای بالای پیشانی را بدون هیچ تعدیلی آشکار می‌کند.",
    },
  },
  {
    key: "curtains_middle",
    nameFa: "مدل پرده‌ای / فرق وسط لایه‌ای",
    englishName: "Curtains / Middle Part",
    audience: "unisex",
    audienceLabelFa: "مردانه و عمومی",
    lengthCategory: "medium",
    lengthLabelFa: "متوسط تا روی گونه",
    textures: ["straight", "wavy", "thick"],
    texturesLabelFa: "صاف تا موج‌دار",
    volumeZoneFa: "حجم جانبی روی شقیقه‌ها و گونه‌ها",
    maintenanceLevel: "نگهداری متوسط",
    maintenanceScore: 2,
    stylingProductFa: "اسپری نمک دریا یا موس حجم‌دهنده سبک",
    barberSpecFa: "طول جلو تا سطح چشم یا بینی با لایه‌های باز به دو طرف؛ پشت و کناره‌ها هم‌راستا با قیچی بدون فید تیز.",
    bestFor: ["oblong", "heart", "diamond", "oval"],
    goodFor: ["square"],
    avoidFor: ["round"],
    description:
      "باز کردن مو از وسط به دو طرف شقیقه که عرض بصری دلنشینی ایجاد کرده و گوشه‌های پیشانی بلند را نرم می‌کند.",
    shapeBenefit: {
      oblong: "بهترین انتخاب برای شکستن طول عمودی و افزودن عرض نرم به دو طرف چهره.",
      heart: "پهنای پیشانی پهن را به‌ظرافت در دو طرف قاب می‌گیرد و چانه را متعادل‌تر می‌کند.",
      diamond: "شقیقه‌های باریک صورت لوزی را پرتر و هماهنگ با گونه‌ها می‌سازد.",
    },
    avoidReason: {
      round: "قاب شدن مو دقیقاً روی دو طرف گونه می‌تواند گردی صورت را بیشتر نشان دهد.",
    },
  },
  {
    key: "messy_fringe",
    nameFa: "چتری بافت‌دار نامنظم",
    englishName: "Messy Fringe",
    audience: "male",
    audienceLabelFa: "مردانه",
    lengthCategory: "medium",
    lengthLabelFa: "متوسط روی پیشانی",
    textures: ["straight", "wavy", "curly"],
    texturesLabelFa: "صاف، موج‌دار و فر ملایم",
    volumeZoneFa: "پوشش ملایم روی پیشانی",
    maintenanceLevel: "نگهداری آسان",
    maintenanceScore: 1,
    stylingProductFa: "کرم تکسچر سبک یا اسپری مات",
    barberSpecFa: "جلوی مو بلندتر از تاج سر با افتادگی طبیعی روی پیشانی؛ کناره‌ها تیپر نرم متوسط.",
    bestFor: ["oblong", "heart", "diamond"],
    goodFor: ["oval", "square"],
    avoidFor: ["round"],
    description:
      "حالت آزاد و جوان‌پسند که برای کاهش بلندی پیشانی یا تعدیل خط رویش عقب‌رفته فوق‌العاده کاربردی است.",
    shapeBenefit: {
      oblong: "ارتفاع عمودی صورت مستطیلی را به‌سادگی کوتاه‌تر و متناسب‌تر نشان می‌دهد.",
      heart: "پهنای پیشانی را می‌پوشاند و تمرکز را به چشم‌ها و چانه می‌برد.",
      diamond: "پیشانی باریک را پرحجم‌تر نشان داده و با عرض گونه‌ها هم‌تراز می‌کند.",
    },
    avoidReason: {
      round: "کوتاه کردن ارتفاع پیشانی، گردی صورت را دوچندان می‌کند.",
    },
  },
  {
    key: "medium_layered_m",
    nameFa: "متوسط لایه‌ای و موج‌دار",
    englishName: "Medium Layered Flow",
    audience: "unisex",
    audienceLabelFa: "عمومی و مردانه",
    lengthCategory: "medium",
    lengthLabelFa: "متوسط تا بالای شانه",
    textures: ["wavy", "straight", "thick"],
    texturesLabelFa: "موج‌دار و ضخیم",
    volumeZoneFa: "حجم طبیعی در کناره‌ها و پشت سر",
    maintenanceLevel: "نگهداری متوسط",
    maintenanceScore: 2,
    stylingProductFa: "کرم مرطوب‌کننده مو یا لیو-این سبک",
    barberSpecFa: "برش کامل با قیچی در لایه‌های بلندتر؛ حفظ حجم اطراف شقیقه و گوش برای حالت آزاد و طبیعی.",
    bestFor: ["diamond", "square", "oblong", "oval"],
    goodFor: ["heart"],
    avoidFor: ["round"],
    description:
      "مدل آزاد و طبیعی بدون خط‌های سفت؛ لایه‌های موج‌دار اطراف گونه و فک تضاد لطیفی با استخوان‌بندی تیز می‌سازند.",
    shapeBenefit: {
      diamond: "با افزودن حجم در اطراف پیشانی و فک، برجستگی گونه‌ها را کاملاً متوازن می‌کند.",
      square: "حرکت و موج موها، زاویه تیز فک مربعی را بسیار نرم‌تر نشان می‌دهد.",
      oblong: "پهنای جانبی طبیعی مو، طول عمودی صورت کشیده را متعادل می‌کند.",
    },
    avoidReason: {
      round: "اگر حجم بیش از اندازه روی لپ‌ها جمع شود، صورت پرتر دیده می‌شود.",
    },
  },
  {
    key: "curly_taper",
    nameFa: "فر طبیعی با تیپر کناره‌ها",
    englishName: "Curly Top Taper",
    audience: "unisex",
    audienceLabelFa: "عمومی و مردانه",
    lengthCategory: "medium",
    lengthLabelFa: "کوتاه تا متوسط فر",
    textures: ["curly", "wavy", "thick"],
    texturesLabelFa: "فر و موج‌دار",
    volumeZoneFa: "حجم فر در تاج و بالا",
    maintenanceLevel: "نگهداری متوسط",
    maintenanceScore: 2,
    stylingProductFa: "کرم مخصوص فر و دیفیوزر ملایم",
    barberSpecFa: "حفظ بافت طبیعی فر در بالای سر؛ تیپر نرم فقط اطراف گوش و خط پشت گردن بدون از بین بردن فرم بالای شقیقه.",
    bestFor: ["round", "oval", "triangle", "square"],
    goodFor: ["heart"],
    avoidFor: ["oblong"],
    description:
      "بهره‌گیری از حجم طبیعی موهای فر در بالا و کنترل مرتب اطراف گوش برای ساختن یک سیلوئت مرتب و به‌روز.",
    shapeBenefit: {
      round: "حجم عمودی فرها صورت گرد را کشیده‌تر نشان می‌دهد.",
      triangle: "پرحجمی بالای سر، تعادل دلپذیری با خط فک پهن ایجاد می‌کند.",
      square: "انحنای طبیعی فرها تیزی فک مربعی را نرم می‌کند.",
    },
    avoidReason: {
      oblong: "اگر بالای سر بیش از حد بلند شود، صورت کشیده درازتر به نظر می‌رسد.",
    },
  },
  {
    key: "pixie_textured",
    nameFa: "پیکسی بافت‌دار",
    englishName: "Textured Pixie",
    audience: "female",
    audienceLabelFa: "زنانه",
    lengthCategory: "short",
    lengthLabelFa: "کوتاه",
    textures: ["straight", "wavy", "fine"],
    texturesLabelFa: "صاف، موج‌دار و نازک",
    volumeZoneFa: "حجم کنترل‌شده بالا و کنار شقیقه",
    maintenanceLevel: "نگهداری متوسط",
    maintenanceScore: 2,
    stylingProductFa: "کرم فرم‌دهنده سبک یا واکس خشک",
    barberSpecFa: "پشت گردن و کنار گوش‌ها ظریف و لایه‌ای؛ جلوی مو کمی بلندتر با حالت مورب روی پیشانی.",
    bestFor: ["oval", "heart", "round"],
    goodFor: ["square", "diamond"],
    avoidFor: ["oblong"],
    description:
      "کوتاهی جسورانه، شیک و سبک که زیبایی چشم‌ها، ابروها و خط گردن را به‌طرز چشمگیری برجسته می‌کند.",
    shapeBenefit: {
      oval: "به‌زیبایی تقارن صورت بیضی و استخوان گونه را به نمایش می‌گذارد.",
      heart: "با لایه مورب جلوی سر، پیشانی پهن را متعادل کرده و نگاه را به چشم‌ها می‌برد.",
      round: "ایجاد حجم کمی بیشتر در تاج سر به صورت گرد کشیدگی دلنشینی می‌دهد.",
    },
    avoidReason: {
      oblong: "کوتاهی زیاد در طرفین می‌تواند طول صورت کشیده را تشدید کند.",
    },
  },
  {
    key: "classic_bob",
    nameFa: "باب کلاسیک تا فک",
    englishName: "Classic Chin-Length Bob",
    audience: "female",
    audienceLabelFa: "زنانه",
    lengthCategory: "short",
    lengthLabelFa: "کوتاه تا خط فک",
    textures: ["straight", "fine", "wavy"],
    texturesLabelFa: "صاف و کم‌پشت",
    volumeZoneFa: "حجم متمرکز هم‌تراز چانه",
    maintenanceLevel: "نگهداری متوسط",
    maintenanceScore: 2,
    stylingProductFa: "سرم صاف‌کننده و سشوار با برس پهن",
    barberSpecFa: "برش یکدست دقیقاً کمی پایین‌تر از خط فک یا چانه با انحنای ملایم به داخل.",
    bestFor: ["oblong", "heart", "oval"],
    goodFor: ["diamond"],
    avoidFor: ["round", "square", "triangle"],
    description:
      "یک خط افقی زیبا و تمیز در امتداد چانه که پرپشتی فوق‌العاده‌ای به موهای ظریف و صاف می‌دهد.",
    shapeBenefit: {
      oblong: "خط افقی پایین چانه، طول عمودی صورت کشیده را به‌طور کامل متعادل می‌کند.",
      heart: "حجم پایین مو دقیقاً در کنار چانه باریک عرض می‌سازد و تعادل کامل ایجاد می‌کند.",
      oval: "شیک، کلاسیک و هماهنگ با تمام ابعاد متوازن صورت بیضی.",
    },
    avoidReason: {
      round: "برش هم‌تراز چانه پهنای صورت گرد را برجسته‌تر می‌کند.",
      square: "خط افقی سفت کنار فک مربعی، تیزی فک را دوچندان نشان می‌دهد.",
      triangle: "حجم هم‌تراز فک، پایین صورت مثلثی را پهن‌تر می‌کند.",
    },
  },
  {
    key: "lob_layered",
    nameFa: "لاب لایه‌ای (باب بلند تا شانه)",
    englishName: "Layered Lob",
    audience: "female",
    audienceLabelFa: "زنانه",
    lengthCategory: "medium",
    lengthLabelFa: "متوسط تا شانه",
    textures: ["straight", "wavy", "fine", "thick"],
    texturesLabelFa: "همه جنس‌های مو",
    volumeZoneFa: "لایه‌های نرم پایین‌تر از فک",
    maintenanceLevel: "نگهداری آسان",
    maintenanceScore: 1,
    stylingProductFa: "اسپری محافظ حرارت و حالت‌دهنده سبک",
    barberSpecFa: "قد مو کمی بالای شانه یا روی ترقوه با لایه‌های بلند جلوی صورت (Face-Framing) برای کشیدگی و حرکت.",
    bestFor: ["round", "square", "oval", "heart", "triangle", "diamond"],
    goodFor: ["oblong"],
    avoidFor: [],
    description:
      "همه‌کاره‌ترین مدل موی زنانه؛ هم به‌اندازه کافی بلند است که زاویه فک و گردی را بپوشاند و هم سبک و خوش‌حالت است.",
    shapeBenefit: {
      round: "طول کمی پایین‌تر از چانه، خط عمودی می‌سازد و چهره گرد را لاغرتر می‌کند.",
      square: "لایه‌های نرم کنار فک، تیزی استخوان فک مربعی را لطیف‌تر می‌سازد.",
      heart: "پرحجمی ملایم در پایین موها چانه ظریف را کاملاً متوازن می‌کند.",
      triangle: "با لایه‌بندی نرم روی شقیقه و فک، تعادل کل صورت حفظ می‌شود.",
    },
  },
  {
    key: "curtain_bangs",
    nameFa: "چتری پرده‌ای با موهای لایه‌ای",
    englishName: "Curtain Bangs + Layers",
    audience: "female",
    audienceLabelFa: "زنانه",
    lengthCategory: "long",
    lengthLabelFa: "متوسط تا بلند",
    textures: ["straight", "wavy", "thick", "fine"],
    texturesLabelFa: "صاف و موج‌دار",
    volumeZoneFa: "قاب نرم روی شقیقه و گونه",
    maintenanceLevel: "نگهداری متوسط",
    maintenanceScore: 2,
    stylingProductFa: "برس گرد و اسپری حجم‌دهنده ملایم",
    barberSpecFa: "چتری تقسیم‌شده از وسط که روی ابرو کوتاه‌تر و کنار گونه‌ها بلندتر و لایه‌ای می‌شود؛ همراه لایه‌های بلند در قد مو.",
    bestFor: ["oblong", "heart", "diamond", "square", "oval"],
    goodFor: ["round"],
    avoidFor: [],
    description:
      "چتری انعطاف‌پذیر که دو طرف پیشانی و گونه را مانند یک قاب لطیف دربرمی‌گیرد و تقریباً برای همه فرم‌های صورت جذاب است.",
    shapeBenefit: {
      oblong: "پیشانی را می‌شکند و حجم جانبی دلپذیری روی گونه‌ها اضافه می‌کند.",
      heart: "عرض پیشانی پهن را متعادل می‌کند و لطافت طبیعی می‌بخشد.",
      diamond: "در ناحیه شقیقه و فک تعادل نرم برقرار می‌کند.",
      square: "خطوط نرم و منحنی کنار پیشانی، زوایای فک را لطیف‌تر می‌سازد.",
    },
  },
  {
    key: "soft_waves_long",
    nameFa: "موج‌های نرم و بلند",
    englishName: "Long Soft Waves",
    audience: "female",
    audienceLabelFa: "زنانه",
    lengthCategory: "long",
    lengthLabelFa: "بلند",
    textures: ["wavy", "straight", "thick"],
    texturesLabelFa: "موج‌دار، صاف و پرپشت",
    volumeZoneFa: "موج آزاد در میانه و پایین",
    maintenanceLevel: "نگهداری متوسط",
    maintenanceScore: 2,
    stylingProductFa: "روغن سبک ساقه مو و اتو یا بیگودی درشت",
    barberSpecFa: "قد بلند همراه لایه‌های پراکنده از چانه به پایین برای ایجاد حرکت و موج‌های طبیعی بدون سنگینی.",
    bestFor: ["square", "diamond", "oval", "heart"],
    goodFor: ["round", "triangle"],
    avoidFor: ["oblong"],
    description:
      "مدلی کلاسیک و لطیف که با موج‌های درشت، استخوان‌بندی تیز فک و گونه را کاملاً نرم و هماهنگ نشان می‌دهد.",
    shapeBenefit: {
      square: "بهترین تضاد نرم در برابر زاویه تیز فک مربعی.",
      diamond: "در بخش پایین صورت حجم می‌سازد و با گونه‌ها توازن عالی ایجاد می‌کند.",
      heart: "موج‌ها در اطراف شانه و چانه تعادل زیبایی با پیشانی پهن می‌سازند.",
    },
    avoidReason: {
      oblong: "موهای خیلی بلند و بی‌حجم در کناره‌ها صورت کشیده را بلندتر جلوه می‌دهند.",
    },
  },
  {
    key: "side_swept_bangs",
    nameFa: "چتری کج و بلند",
    englishName: "Side-Swept Bangs",
    audience: "female",
    audienceLabelFa: "زنانه",
    lengthCategory: "medium",
    lengthLabelFa: "متوسط تا بلند",
    textures: ["straight", "wavy", "fine"],
    texturesLabelFa: "صاف، نازک و موج‌دار",
    volumeZoneFa: "خط مورب روی پیشانی",
    maintenanceLevel: "نگهداری متوسط",
    maintenanceScore: 2,
    stylingProductFa: "سشوار با شانه نرم و فیکساتور سبک",
    barberSpecFa: "چتری بلند مایل به یک طرف از روی خط ابرو تا گوشه بیرونی چشم، متصل به لایه‌های بلند کناری.",
    bestFor: ["round", "square", "triangle", "heart"],
    goodFor: ["oval", "oblong", "diamond"],
    avoidFor: [],
    description:
      "خط مورب روی پیشانی تقارن بیش‌ازحد گرد یا مربعی را می‌شکند و تمرکز را به چشم‌ها منتقل می‌کند.",
    shapeBenefit: {
      round: "خط مورب چتری چهره گرد را به‌طرز محسوسی کشیده‌تر نشان می‌دهد.",
      square: "سختی خط افقی پیشانی و فک مربعی را می‌شکند.",
      triangle: "توجه را به سمت بالا و چشم‌ها جلب کرده و عرض پیشانی را تقویت می‌کند.",
      heart: "گوشه‌های پهن پیشانی را نرم و ظریف‌تر نشان می‌دهد.",
    },
  },
  {
    key: "shoulder_shag",
    nameFa: "مدل شگ لایه‌ای تا شانه",
    englishName: "Modern Shoulder Shag",
    audience: "unisex",
    audienceLabelFa: "عمومی و زنانه",
    lengthCategory: "medium",
    lengthLabelFa: "متوسط پرحجم",
    textures: ["wavy", "curly", "thick"],
    texturesLabelFa: "موج‌دار، فر و پرپشت",
    volumeZoneFa: "حجم بافت‌دار در بالا و اطراف گونه",
    maintenanceLevel: "نگهداری آسان",
    maintenanceScore: 1,
    stylingProductFa: "کرم فر یا اسپری نمک دریایی",
    barberSpecFa: "لایه‌های کوتاه‌تر در تاج سر و اطراف شقیقه برای ایجاد حجم بالا و سبک‌تر کردن انتهای موها.",
    bestFor: ["triangle", "oblong", "oval", "diamond"],
    goodFor: ["square"],
    avoidFor: ["round"],
    description:
      "استایلی آزاد، پرتحرک و بسیار پرحجم در بالا و اطراف پیشانی که برای موهای موج‌دار و فر ایده‌آل است.",
    shapeBenefit: {
      triangle: "حجم لایه‌ای در نیمه بالایی صورت، پهنای خط فک را کاملاً متعادل می‌کند.",
      oblong: "لایه‌های کوتاه جانبی عرض بصری فوق‌العاده‌ای به چهره کشیده می‌دهند.",
      diamond: "در ناحیه شقیقه و خط فک حجم متوازن ایجاد می‌کند.",
    },
    avoidReason: {
      round: "حجم بافت‌دار در اطراف لپ‌ها ممکن است صورت گرد را پهن‌تر جلوه دهد.",
    },
  },
  {
    key: "sleek_ponytail",
    nameFa: "جمعِ صاف و کشیده (دم‌اسبی مرتب)",
    englishName: "Sleek Ponytail / Bun",
    audience: "female",
    audienceLabelFa: "زنانه",
    lengthCategory: "long",
    lengthLabelFa: "متوسط تا بلند",
    textures: ["straight", "wavy", "thick"],
    texturesLabelFa: "صاف و قابل جمع شدن",
    volumeZoneFa: "کاملاً باز و مرتب در اطراف صورت",
    maintenanceLevel: "نگهداری آسان",
    maintenanceScore: 1,
    stylingProductFa: "سرم صاف‌کننده و شانه دندانه ریز",
    barberSpecFa: "جمع شدن موها در ارتفاع متوسط تا بالا (هم‌تراز با زاویه گونه) برای ایجاد لیفت طبیعی چهره.",
    bestFor: ["oval", "round"],
    goodFor: ["square", "diamond"],
    avoidFor: ["oblong", "heart"],
    description:
      "حالتی بسیار تمیز، رسمی و لیفت‌کننده که تمام توجه را روی خط ابرو، چشم‌ها و زاویه استخوان گونه نگه می‌دارد.",
    shapeBenefit: {
      oval: "تقارن صورت بیضی را در شیک‌ترین حالت مجلسی یا اداری نشان می‌دهد.",
      round: "وقتی در ارتفاع بالا بسته شود، حالت لیفت عمودی و کشیدگی به چهره می‌دهد.",
    },
    avoidReason: {
      oblong: "باز ماندن کامل اطراف چهره و ارتفاع بالا ممکن است صورت کشیده را بلندتر نشان دهد.",
      heart: "پهنای بالای پیشانی را بدون هیچ قاب کناری نمایان می‌کند.",
    },
  },
];

export function getHairMatchScore(item: HairStyleCatalogItem, shape: FaceShapeId): number {
  if (item.bestFor.includes(shape)) {
    const idx = item.bestFor.indexOf(shape);
    return Math.max(88, 96 - idx * 2);
  }
  if (item.goodFor.includes(shape)) {
    const idx = item.goodFor.indexOf(shape);
    return Math.max(76, 84 - idx * 3);
  }
  if (item.avoidFor.includes(shape)) {
    return 47;
  }
  return 68;
}

export function getHairstylesForFaceShape(
  shape: FaceShapeId,
  preference: StylePreference = "neutral"
): {
  recommended: HairStyleCatalogItem[];
  avoid: HairStyleCatalogItem[];
} {
  const byPref = (item: HairStyleCatalogItem) => {
    if (preference === "male") return item.audience === "male" || item.audience === "unisex";
    if (preference === "female") return item.audience === "female" || item.audience === "unisex";
    return true;
  };
  const audienceRank = (item: HairStyleCatalogItem) => {
    if (preference === "female") return item.audience === "female" ? 0 : 1;
    if (preference === "male") return item.audience === "male" ? 0 : 1;
    return 0;
  };
  const pool = HAIR_STYLES.filter(byPref);
  const best = pool
    .filter((h) => h.bestFor.includes(shape))
    .sort((a, b) => audienceRank(a) - audienceRank(b));
  const good = pool
    .filter((h) => !h.bestFor.includes(shape) && h.goodFor.includes(shape))
    .sort((a, b) => audienceRank(a) - audienceRank(b));
  const avoid = pool.filter((h) => h.avoidFor.includes(shape));
  return {
    recommended: [...best, ...good],
    avoid,
  };
}
