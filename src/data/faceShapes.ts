import { FaceShapeId } from "../types/face";

export interface FaceShapeMeta {
  id: FaceShapeId;
  nameFa: string;
  shortTag: string;
  idealRatioRange: string;
  summary: string;
  proportions: {
    forehead: number;
    cheekbones: number;
    jawline: number;
    chin: number;
  };
  keyMarkers: string[];
  svgOutlinePath: string;
  caliperLines: {
    forehead: [number, number, number]; // [x1, x2, y]
    cheek: [number, number, number];
    jaw: [number, number, number];
  };
}

export const FACE_SHAPES: Record<FaceShapeId, FaceShapeMeta> = {
  oval: {
    id: "oval",
    nameFa: "بیضی",
    shortTag: "متعادل و هماهنگ",
    idealRatioRange: "۱.۳۵ تا ۱.۵۵",
    summary:
      "طول صورت حدود یک‌ونیم برابر عرض آن است. گونه‌ها اندکی عریض‌ترین بخش هستند و خط فک با انحنای نرم به چانه‌ای متناسب ختم می‌شود.",
    proportions: { forehead: 88, cheekbones: 100, jawline: 82, chin: 54 },
    keyMarkers: [
      "عرض گونه‌ها کمی بیشتر از پیشانی و فک است",
      "زاویه فک نرم و بدون شکستگی تیز است",
      "توازن طبیعی میان سه بخش عمودی چهره",
    ],
    svgOutlinePath:
      "M 60 16 C 84 16, 98 36, 99 66 C 100 94, 92 122, 81 138 C 72 150, 66 156, 60 156 C 54 156, 48 150, 39 138 C 28 122, 20 94, 21 66 C 22 36, 36 16, 60 16 Z",
    caliperLines: {
      forehead: [26, 94, 42],
      cheek: [21, 99, 76],
      jaw: [29, 91, 118],
    },
  },
  round: {
    id: "round",
    nameFa: "گرد",
    shortTag: "نرم و منحنی",
    idealRatioRange: "۱.۰۵ تا ۱.۲۵",
    summary:
      "طول و عرض صورت بسیار به هم نزدیک‌اند. گونه‌ها پر و پهن‌ترین ناحیه چهره هستند و خط فک و چانه قوسی کاملاً ملایم بدون زاویه تیز دارند.",
    proportions: { forehead: 86, cheekbones: 100, jawline: 86, chin: 64 },
    keyMarkers: [
      "نسبت طول به عرض نزدیک به ۱ است",
      "خط فک منحنی و بدون گوشه‌های برجسته",
      "گونه‌های پر و چانه گرد",
    ],
    svgOutlinePath:
      "M 60 26 C 88 26, 104 48, 104 82 C 104 114, 90 144, 60 146 C 30 144, 16 114, 16 82 C 16 48, 32 26, 60 26 Z",
    caliperLines: {
      forehead: [24, 96, 48],
      cheek: [16, 104, 82],
      jaw: [25, 95, 118],
    },
  },
  square: {
    id: "square",
    nameFa: "مربعی",
    shortTag: "زاویه‌دار و ساختاریافته",
    idealRatioRange: "۱.۰۸ تا ۱.۳۰",
    summary:
      "عرض پیشانی، گونه‌ها و خط فک تقریباً برابر است. ویژگی شاخص این فرم، خط فک پهن، مستقیم و زاویه فکی قوی و مشخص است.",
    proportions: { forehead: 96, cheekbones: 100, jawline: 96, chin: 72 },
    keyMarkers: [
      "عرض پیشانی، گونه و فک تقریباً هم‌اندازه است",
      "زاویه استخوان فک کاملاً مشخص و قوی",
      "چانه نسبتاً تخت و پهن",
    ],
    svgOutlinePath:
      "M 60 22 C 86 22, 99 28, 100 46 L 100 112 C 100 128, 94 136, 80 142 C 72 146, 68 147, 60 147 C 52 147, 48 146, 40 142 C 26 136, 20 128, 20 112 L 20 46 C 21 28, 34 22, 60 22 Z",
    caliperLines: {
      forehead: [21, 99, 44],
      cheek: [20, 100, 80],
      jaw: [21, 99, 120],
    },
  },
  oblong: {
    id: "oblong",
    nameFa: "مستطیلی (کشیده)",
    shortTag: "عمودی و کشیده",
    idealRatioRange: "بیش از ۱.۵۵",
    summary:
      "طول صورت به‌وضوح بیشتر از عرض آن است و خطوط کناری صورت از شقیقه‌ها تا فک تقریباً موازی و مستقیم پایین می‌آیند.",
    proportions: { forehead: 94, cheekbones: 100, jawline: 90, chin: 62 },
    keyMarkers: [
      "طول عمودی صورت شاخص‌ترین بُعد است",
      "پیشانی، گونه‌ها و فک عرض نزدیک به هم دارند",
      "گونه‌ها کشیده و خطوط کناری نسبتاً صاف",
    ],
    svgOutlinePath:
      "M 60 10 C 82 10, 94 22, 94 42 L 94 114 C 94 134, 86 148, 72 156 C 67 159, 64 160, 60 160 C 56 160, 53 159, 48 156 C 34 148, 26 134, 26 114 L 26 42 C 26 22, 38 10, 60 10 Z",
    caliperLines: {
      forehead: [27, 93, 38],
      cheek: [26, 94, 80],
      jaw: [28, 92, 124],
    },
  },
  heart: {
    id: "heart",
    nameFa: "قلبی",
    shortTag: "پیشانی پهن و چانه ظریف",
    idealRatioRange: "۱.۲۵ تا ۱.۴۸",
    summary:
      "پیشانی و ناحیه بالای گونه‌ها عریض‌ترین بخش صورت است و عرض صورت به‌تدریج به سمت خط فک باریک شده و به چانه‌ای ظریف یا کمی نوک‌تیز می‌رسد.",
    proportions: { forehead: 100, cheekbones: 96, jawline: 74, chin: 44 },
    keyMarkers: [
      "پیشانی پهن‌ترین یا هم‌عرض با بالای گونه‌هاست",
      "خط فک به‌وضوح باریک‌تر از پیشانی",
      "چانه ظریف، باریک یا کمی تیز",
    ],
    svgOutlinePath:
      "M 60 22 C 74 14, 100 22, 102 52 C 103 78, 94 104, 82 126 C 74 140, 66 154, 60 156 C 54 154, 46 140, 38 126 C 26 104, 17 78, 18 52 C 20 22, 46 14, 60 22 Z",
    caliperLines: {
      forehead: [20, 100, 44],
      cheek: [21, 99, 76],
      jaw: [35, 85, 118],
    },
  },
  diamond: {
    id: "diamond",
    nameFa: "لوزی (الماسی)",
    shortTag: "گونه‌های برجسته و بلند",
    idealRatioRange: "۱.۳۵ تا ۱.۵۵",
    summary:
      "استخوان‌های گونه به‌طور محسوس پهن‌ترین و برجسته‌ترین بخش صورت هستند، در حالی که هم پیشانی و هم خط فک به‌وضوح باریک‌تر از گونه‌ها می‌باشند.",
    proportions: { forehead: 78, cheekbones: 100, jawline: 74, chin: 46 },
    keyMarkers: [
      "گونه‌ها عریض‌ترین و شاخص‌ترین بخش چهره هستند",
      "پیشانی و فک هر دو باریک‌تر از گونه‌ها",
      "چانه نسبتاً باریک و زاویه‌دار",
    ],
    svgOutlinePath:
      "M 60 14 C 76 14, 88 30, 92 48 L 103 78 C 104 84, 101 92, 95 104 L 80 132 C 72 146, 65 156, 60 156 C 55 156, 48 146, 40 132 L 25 104 C 19 92, 16 84, 17 78 L 28 48 C 32 30, 44 14, 60 14 Z",
    caliperLines: {
      forehead: [31, 89, 44],
      cheek: [17, 103, 80],
      jaw: [35, 85, 120],
    },
  },
  triangle: {
    id: "triangle",
    nameFa: "مثلثی (گلابی)",
    shortTag: "فک پهن و پیشانی باریک",
    idealRatioRange: "۱.۲۲ تا ۱.۴۵",
    summary:
      "خط فک پهن‌ترین و قوی‌ترین بخش صورت است و عرض چهره به سمت گونه‌ها و به‌ویژه پیشانی به‌تدریج کمتر و باریک‌تر می‌شود.",
    proportions: { forehead: 76, cheekbones: 88, jawline: 100, chin: 66 },
    keyMarkers: [
      "عرض خط فک از عرض پیشانی و گونه بیشتر است",
      "پیشانی نسبتاً باریک‌تر و جمع‌وجورتر",
      "بخش پایینی صورت استحکام و حجم بیشتری دارد",
    ],
    svgOutlinePath:
      "M 60 18 C 76 18, 86 30, 88 50 L 95 86 L 103 118 C 104 132, 95 142, 78 148 C 70 151, 65 152, 60 152 C 55 152, 50 151, 42 148 C 25 142, 16 132, 17 118 L 25 86 L 32 50 C 34 30, 44 18, 60 18 Z",
    caliperLines: {
      forehead: [34, 86, 44],
      cheek: [25, 95, 82],
      jaw: [17, 103, 120],
    },
  },
};

export const FACE_SHAPE_ORDER: FaceShapeId[] = [
  "oval",
  "round",
  "square",
  "oblong",
  "heart",
  "diamond",
  "triangle",
];

export function formatFaNumber(value: number, decimals = 0): string {
  return value.toLocaleString("fa-IR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
