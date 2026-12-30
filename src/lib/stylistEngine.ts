import {
  BalanceGoal,
  BeardPatternType,
  BrowWidthType,
  ChinProjectionType,
  CowlickFrontType,
  EyeSizeLevel,
  FaceScaleLevel,
  FaceShapeId,
  FacialMetrics,
  ForeheadHeightType,
  HairDensityType,
  HairTextureType,
  HijabStyleType,
  NeckLengthType,
  NoseBridgeType,
  NoseToEyeLevel,
  RxLevelType,
  SpacingLevel,
  StructuredAiTraits,
  TempleRecessionType,
  ThirdLevel,
  UserProfile,
} from "../types/face";
import type { BeardStyleCatalogItem } from "../data/beardStyles";
import type { GlassesStyleCatalogItem } from "../data/glassesStyles";
import type { HairStyleCatalogItem } from "../data/hairStyles";

export interface HairTextureOption {
  id: HairTextureType;
  labelFa: string;
  shortLabelFa: string;
  code: string;
  hintFa: string;
}

export const HAIR_TEXTURE_OPTIONS: HairTextureOption[] = [
  {
    id: "spiky_1c",
    labelFa: "سوزنی / سیخ‌شو",
    shortLabelFa: "سوزنی",
    code: "1C",
    hintFa: "وقتی کوتاه می‌زنی سیخ می‌شود و می‌ایستد",
  },
  {
    id: "straight_1ab",
    labelFa: "لخت و صاف",
    shortLabelFa: "لخت",
    code: "1A–1B",
    hintFa: "صاف و بی‌موج می‌خوابد و زود شل می‌شود",
  },
  {
    id: "wavy_2",
    labelFa: "موج‌دار / حالت‌دار",
    shortLabelFa: "موج‌دار",
    code: "2A–2C",
    hintFa: "نه کاملاً صافه نه فر؛ موج نرم دارد",
  },
  {
    id: "loose_curl_3a",
    labelFa: "فر درشت",
    shortLabelFa: "فر درشت",
    code: "3A",
    hintFa: "حلقه‌های درشت، باز و فنری دارد",
  },
  {
    id: "tight_curl_3bc",
    labelFa: "فر ریز و پرحجم",
    shortLabelFa: "فر ریز",
    code: "3B–3C",
    hintFa: "حلقه‌های تنگ؛ بعد خشک شدن جمع می‌شود",
  },
  {
    id: "coily_4",
    labelFa: "فر خیلی ریز / وز",
    shortLabelFa: "آفرو/وز",
    code: "4A–4C",
    hintFa: "بسیار پرحجم و خیلی کوتاه‌تر از قد خیس",
  },
];

export const HAIR_TEXTURE_LABELS: Record<HairTextureType, string> = HAIR_TEXTURE_OPTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item.labelFa;
    return acc;
  },
  {} as Record<HairTextureType, string>
);

export const BALANCE_GOAL_LABELS: Record<BalanceGoal, string> = {
  shorten_upper_third: "متوازن‌تر کردن پیشانی بلند",
  lengthen_upper_third: "بازتر کردن پیشانی کوتاه",
  lengthen_lower_third: "پرتر نشان دادن چانه کوچک",
  shorten_lower_third: "جمع‌تر نشان دادن پایین صورت",
  break_long_midface: "شکستن کشیدگی میانه صورت",
  add_side_width: "افزودن عرض به کنار صورت",
  soften_jaw_angles: "نرم‌تر کردن زوایای تیز فک",
  define_jaw_angles: "ساختاردهی بیشتر به خط فک",
};

export interface EffectiveStylistContext {
  shape: FaceShapeId;
  gender: "male" | "female";
  isChild: boolean;
  goals: BalanceGoal[];
  hairTexture: HairTextureType | null;
  hairDensity: HairDensityType;
  foreheadHeight: ForeheadHeightType;
  templeRecession: TempleRecessionType;
  cowlickFront: CowlickFrontType;
  beardPattern: BeardPatternType;
  browWidth: BrowWidthType;
  eyeSpacing: SpacingLevel;
  eyeSize: EyeSizeLevel;
  interBrowSpacing: SpacingLevel;
  noseToEyeSpacing: NoseToEyeLevel;
  noseLengthRatio: ThirdLevel;
  philtrumRatio: ThirdLevel;
  mouthToNoseRatio: NoseToEyeLevel;
  faceScale: FaceScaleLevel;
  neckLength: NeckLengthType;
  noseBridge: NoseBridgeType;
  chinProjection: ChinProjectionType;
  wearsRxGlasses: RxLevelType;
  hijabStyle: HijabStyleType;
  currentGlassesCode?: string;
  hasGlasses: boolean;
  hasBeard: boolean;
  naturalStrengthFa: string;
  goldenRuleFa: string;
}

export interface ScoredBeardResult {
  item: BeardStyleCatalogItem;
  score: number;
  tailoredActionFa: string;
  tailoredDontDoFa: string;
  mustacheTipFa?: string;
  matchLabelFa: string;
  barberCopyText: string;
}

export interface ScoredGlassesResult {
  item: GlassesStyleCatalogItem;
  score: number;
  templeCodeRange: string;
  tailoredActionFa: string;
  tailoredDontDoFa: string;
  bridgeTipFa: string;
  browThicknessTipFa: string;
  mirrorChecksFa: string[];
  matchLabelFa: string;
  opticianCopyText: string;
  harmonyShifted?: boolean;
}

export interface ScoredHairstyleResult {
  item: HairStyleCatalogItem;
  score: number;
  breakdown: {
    balance: number; // /40
    physical: number; // /30
    micro: number; // /20
    vibe: number; // /10
    penalty: number;
  };
  tailoredActionFa: string;
  tailoredDontDoFa: string;
  templeGlassesTipFa?: string;
  matchLabelFa: string;
  barberCopyText: string;
}

export function deriveBalanceGoals(
  shape: FaceShapeId,
  metrics?: FacialMetrics | null,
  profile?: UserProfile | null,
  aiTraits?: StructuredAiTraits | null
): BalanceGoal[] {
  const goals = new Set<BalanceGoal>(metrics?.microRatios?.balanceGoals ?? []);

  // Explicit user/AI forehead height overrides estimated MediaPipe hairline
  const forehead =
    profile?.foreheadHeight ??
    aiTraits?.foreheadHeight ??
    (metrics?.facialThirds?.[0]
      ? metrics.facialThirds[0] > 36
        ? "tall"
        : metrics.facialThirds[0] < 30
          ? "short"
          : "balanced"
      : "balanced");

  if (forehead === "tall") {
    goals.delete("lengthen_upper_third");
    goals.add("shorten_upper_third");
  } else if (forehead === "short") {
    goals.delete("shorten_upper_third");
    goals.add("lengthen_upper_third");
  }

  // Optional receding chin chip boosts lower-third balance
  if (profile?.chinProjection === "receding") {
    goals.delete("shorten_lower_third");
    goals.add("lengthen_lower_third");
  } else if (profile?.chinProjection === "prominent") {
    goals.add("shorten_lower_third");
  }

  // Shape-derived baseline goals when metrics aren't present (manual quick-pick mode)
  if (shape === "round") {
    goals.add("define_jaw_angles");
    if (!goals.has("shorten_upper_third")) goals.add("lengthen_upper_third");
  } else if (shape === "oblong") {
    goals.add("add_side_width");
    if (!goals.has("lengthen_upper_third")) goals.add("shorten_upper_third");
  } else if (shape === "square") {
    goals.add("soften_jaw_angles");
  } else if (shape === "heart") {
    goals.add("lengthen_lower_third");
    if (!goals.has("lengthen_upper_third")) goals.add("shorten_upper_third");
  } else if (shape === "diamond") {
    goals.add("add_side_width");
  } else if (shape === "triangle") {
    goals.add("lengthen_upper_third");
    goals.add("add_side_width");
  }

  return Array.from(goals).slice(0, 3);
}

export function buildEffectiveStylistContext(
  shape: FaceShapeId,
  metrics?: FacialMetrics | null,
  profile?: UserProfile | null,
  aiTraits?: StructuredAiTraits | null
): EffectiveStylistContext {
  const goals = deriveBalanceGoals(shape, metrics, profile, aiTraits);
  const aiTex =
    aiTraits?.observedHairTexture && aiTraits.observedHairTexture !== "unknown"
      ? aiTraits.observedHairTexture
      : null;

  const hairTexture = profile?.hairTexture ?? aiTex ?? null;
  const hairDensity: HairDensityType = profile?.hairDensity ?? aiTraits?.hairDensity ?? "medium";
  const foreheadHeight: ForeheadHeightType =
    profile?.foreheadHeight ??
    aiTraits?.foreheadHeight ??
    (goals.includes("shorten_upper_third")
      ? "tall"
      : goals.includes("lengthen_upper_third")
        ? "short"
        : "balanced");
  const templeRecession: TempleRecessionType =
    profile?.templeRecession ?? aiTraits?.templeRecession ?? "none";
  const cowlickFront: CowlickFrontType = profile?.cowlickFront ?? "flat";
  const eyeSize: EyeSizeLevel = metrics?.microRatios?.eyeSize ?? "balanced";
  const hasGlasses = Boolean(profile?.wearsRxGlasses && profile.wearsRxGlasses !== "no");
  const hasBeard =
    profile?.gender !== "female" &&
    (!profile?.age || profile.age >= 14) &&
    profile?.beardPattern !== "none";

  const naturalStrengthMap: Record<FaceShapeId, string> = {
    oval: "تقارن کلی عرض گونه، پیشانی و فک تو خیلی متعادله — هدف ما فقط اینه که این هماهنگی بیشتر به چشم بیاد.",
    round: "انحنای نرم گونه‌ها و جوانی خطوط صورتت خیلی خوش‌برخورده — فقط با کمی ساختار در کنار سر، خوش‌فرم‌تر میشه.",
    square: "خط فک محکم و ساختار استخوانی واضحت نقطه قوت اصلی صورتته — هدف ما حفظ این قدرت با خطوط مرتبه.",
    oblong: "استخوان‌بندی منظم و عرض یکنواخت صورتت خیلی شیکه — فقط با کمی تعادل عمودی و افقی عالی‌تر میشه.",
    heart: "برجستگی گونه و خط چشم‌های تو خیلی گیراست — هدف ما آوردن کمی توازن نرم به پایین صورته.",
    diamond: "استخوان گونه خوش‌فرم و زاویه‌دارت دقیقاً نقطه قوت صورتته — فقط بالا و پایین رو باهاش هماهنگ می‌کنیم.",
    triangle: "فک قوی و متعادل تو پایه خیلی خوبی می‌سازه — فقط با کمی حجم در بالای سر، توازن کامل میشه.",
  };

  const naturalStrengthFa = aiTraits?.naturalStrengthFa?.trim() || naturalStrengthMap[shape];

  const ruleParts: string[] = [];
  if (goals.includes("shorten_upper_third")) {
    ruleParts.push("جلوی مو رو کمی پایین و بافت‌دار نگه دار");
  } else if (goals.includes("lengthen_upper_third")) {
    ruleParts.push("پیشانیت رو بازتر نگه دار و بالا کمی حجم بده");
  } else {
    ruleParts.push("تاج سر رو متعادل و بدون حجم اضافی نگه دار");
  }

  if (goals.includes("define_jaw_angles")) {
    ruleParts.push("کنار گوش رو فید و جمع بزن");
  } else if (goals.includes("add_side_width")) {
    ruleParts.push("کنار شقیقه و گوش رو کمی پرتر بذار");
  } else {
    ruleParts.push("کناره‌ها رو تیپر نرم بزن");
  }

  if (hasBeard && goals.includes("lengthen_lower_third")) {
    ruleParts.push("ریش چونه رو ۳ تا ۵ میل پرتر از گونه بذار");
  } else if (hasBeard && goals.includes("shorten_lower_third")) {
    ruleParts.push("زیر چونه رو کوتاه و جمع نگه دار");
  } else if (hairTexture === "tight_curl_3bc" || hairTexture === "coily_4") {
    ruleParts.push("همیشه روی موی خشک کوتاه کن");
  } else if (hairTexture === "spiky_1c") {
    ruleParts.push("بغل‌ها یا خیلی کوتاه فید یا بلندِ خوابیده");
  }

  const isChild = Boolean(profile?.age && profile.age < 14);
  const gender: "male" | "female" = profile?.gender === "female" ? "female" : "male";
  const mr = metrics?.microRatios;
  const beardPattern: BeardPatternType =
    profile?.beardPattern ?? aiTraits?.beardPattern ?? "full_even";
  const browWidth: BrowWidthType =
    profile?.browWidth ?? aiTraits?.browWidth ?? "medium";

  return {
    shape,
    gender,
    isChild,
    goals,
    hairTexture,
    hairDensity,
    foreheadHeight,
    templeRecession,
    cowlickFront,
    beardPattern,
    browWidth,
    eyeSpacing: mr?.eyeSpacing ?? "balanced",
    eyeSize,
    interBrowSpacing: mr?.interBrowSpacing ?? "balanced",
    noseToEyeSpacing: mr?.noseToEyeSpacing ?? "balanced",
    noseLengthRatio: mr?.noseLengthRatio ?? "balanced",
    philtrumRatio: mr?.philtrumRatio ?? "balanced",
    mouthToNoseRatio: mr?.mouthToNoseRatio ?? "balanced",
    faceScale: mr?.faceScale ?? "medium",
    neckLength: profile?.neckLength ?? "medium",
    noseBridge: profile?.noseBridge ?? "medium",
    chinProjection: profile?.chinProjection ?? "neutral",
    wearsRxGlasses: profile?.wearsRxGlasses ?? "no",
    hijabStyle: profile?.hijabStyle ?? "none",
    currentGlassesCode: profile?.currentGlassesCode,
    hasGlasses,
    hasBeard: !isChild && gender === "male" && beardPattern !== "none",
    naturalStrengthFa,
    goldenRuleFa: ruleParts.join("، ") + ".",
  };
}

/**
 * Deterministic Phase 0+1 Stylist Engine scoring for Hairstyles:
 * 40% Balance Goals & Shape + 30% Physical Hair Reality + 20% Micro Features + 10% Vibe/Preference - Harmony Penalties
 */
export function scoreHairstyleForContext(
  item: HairStyleCatalogItem,
  ctx: EffectiveStylistContext
): ScoredHairstyleResult {
  // 1) Balance Goals & Face Shape (0..40)
  let balance = 22;
  if (item.bestFor.includes(ctx.shape)) {
    const rank = item.bestFor.indexOf(ctx.shape);
    balance = Math.max(28, 33 - rank * 2);
  } else if (item.goodFor.includes(ctx.shape)) {
    balance = 24;
  } else if (item.avoidFor.includes(ctx.shape)) {
    balance = 9;
  }

  if (item.solvesGoals?.length) {
    const solved = item.solvesGoals.filter((g) => ctx.goals.includes(g)).length;
    balance += Math.min(7, solved * 4);
  }
  if (item.conflictsWithGoals?.length) {
    const conflicts = item.conflictsWithGoals.filter((g) => ctx.goals.includes(g)).length;
    balance -= conflicts * 10;
  }
  balance = Math.max(4, Math.min(40, balance));

  // 2) Physical Hair Texture, Density & Recession (0..30)
  let physical = 20;
  if (ctx.hairTexture) {
    if (item.hairTypes?.includes(ctx.hairTexture)) {
      const texRank = item.hairTypes.indexOf(ctx.hairTexture);
      physical = Math.max(25, 29 - texRank);
    } else if (item.avoidHairTypes?.includes(ctx.hairTexture)) {
      physical = 7;
    } else {
      physical = 14;
    }
  }
  if (item.densityFit?.length) {
    if (item.densityFit.includes(ctx.hairDensity)) physical += 1;
    else if (ctx.hairDensity === "low" && !item.densityFit.includes("low")) physical -= 8;
  }
  physical = Math.max(4, Math.min(30, physical));

  // 3) Micro Features (forehead, eyeSize, cowlick, temple recession) (0..20)
  let micro = 13;
  let penalty = 0;

  if (ctx.foreheadHeight === "tall" && item.solvesGoals?.includes("shorten_upper_third")) {
    micro += 4;
  } else if (ctx.foreheadHeight === "tall" && item.conflictsWithGoals?.includes("shorten_upper_third")) {
    micro -= 6;
  }
  if (ctx.foreheadHeight === "short" && item.solvesGoals?.includes("lengthen_upper_third")) {
    micro += 4;
  } else if (ctx.foreheadHeight === "short" && item.conflictsWithGoals?.includes("lengthen_upper_third")) {
    micro -= 6;
  }

  // Eye size + heavy fringe rule (Layer C)
  if (ctx.eyeSize === "small" && (item.key === "edgar_crop" || item.key === "french_crop")) {
    penalty += 9;
  }

  // Temple recession penalty (Layer C — men)
  if (ctx.templeRecession !== "none") {
    const recFactor = ctx.templeRecession === "noticeable" ? 2 : 1;
    if (["pompadour", "slick_back", "curtains_middle"].includes(item.key)) {
      penalty += 15 * recFactor;
    } else if (["buzz_fade", "crew_cut", "textured_crop", "ivy_league", "skin_fade_short"].includes(item.key)) {
      micro += 3;
    }
  }

  // Front cowlick rule (Layer C Rule #13)
  if (ctx.cowlickFront === "upward_swirl" && ["french_crop", "edgar_crop", "two_block"].includes(item.key)) {
    penalty += 22;
  }

  // Women short neck vs chin-length bob (Layer C Rule #14)
  if (ctx.gender === "female" && ctx.neckLength === "short" && item.key === "classic_bob") {
    penalty += 14;
  }

  // Women hijab framing bonus (Layer C Rule #12)
  if (ctx.gender === "female" && ctx.hijabStyle === "full_frame") {
    if (["face_framing_long", "low_bun", "french_bob", "curtain_bangs"].includes(item.key)) {
      micro += 4;
    }
  }

  micro = Math.max(4, Math.min(20, micro));

  // 4) Vibe / Practicality baseline (0..10)
  const vibe = item.maintenanceScore === 1 ? 8 : item.maintenanceScore === 2 ? 7 : 6;

  // Child gender preference adjustment (keep recommendations natural for boys vs girls)
  let childGenderAdj = 0;
  if (ctx.isChild && item.audience === "child") {
    if (ctx.gender === "male") {
      if (item.key === "child_classic_short") childGenderAdj = 6;
      else if (item.key === "child_soft_taper") childGenderAdj = 5;
      else if (item.key === "child_light_bangs") childGenderAdj = 1;
      else if (item.key === "child_comfy_bob" || item.key === "child_braid_pony") childGenderAdj = -14;
    } else {
      if (item.key === "child_comfy_bob") childGenderAdj = 6;
      else if (item.key === "child_braid_pony") childGenderAdj = 5;
      else if (item.key === "child_light_bangs") childGenderAdj = 2;
      else if (item.key === "child_classic_short" || item.key === "child_soft_taper") childGenderAdj = -10;
    }
  }

  const total = Math.max(
    18,
    Math.min(96, Math.round(balance + physical + micro + vibe - penalty + childGenderAdj))
  );

  let matchLabelFa = "جایگزین مناسب";
  if (total >= 86) matchLabelFa = "انتخاب اول شما";
  else if (total >= 74) matchLabelFa = "بسیار هماهنگ";
  else if (total < 55) matchLabelFa = "پیشنهاد نمی‌شود";

  const templeGlassesTipFa =
    ctx.hasGlasses && ctx.hasBeard && item.audience === "male"
      ? "کنار شقیقه رو تیپر نرم بزن تا دسته عینک تمیز روی مو بخوابد و با خط ریش هماهنگ بشه."
      : undefined;

  let tailoredActionFa =
    item.actionFa || item.shapeBenefit[ctx.shape] || item.description;

  if (ctx.hairTexture === "tight_curl_3bc" || ctx.hairTexture === "coily_4") {
    if (["curly_taper", "curly_fringe", "afro_taper"].includes(item.key)) {
      tailoredActionFa += " حتماً روی موی خشک شکل داده بشه چون فر بعد از خشک‌شدن جمع میشه.";
    }
  } else if (ctx.hairTexture === "spiky_1c" && item.hairTypes?.includes("spiky_1c")) {
    tailoredActionFa += " چون موهات سوزنیه، کناره‌ها رو یا خیلی کوتاه فید بزن یا آن‌قدر بلند بذار که خودش بخوابه.";
  }

  const tailoredDontDoFa =
    item.actionBrief?.dontDoFa ||
    item.avoidReason?.[ctx.shape] ||
    "از تغییر خیلی شدید قد در جلوی سر بدون هماهنگی با پیشانیت دوری کن.";

  const barberCopyParts = [
    `مدل ${item.nameFa} (${item.englishName})`,
    item.actionBrief?.lengthRangeOrAnchorFa ? `بالا/جلو: ${item.actionBrief.lengthRangeOrAnchorFa}` : null,
    item.actionBrief?.sideFadeOrGuardFa ? `کنار/پشت: ${item.actionBrief.sideFadeOrGuardFa}` : null,
    item.actionBrief?.textureTechniqueFa ? `تکنیک: ${item.actionBrief.textureTechniqueFa}` : null,
    templeGlassesTipFa ? `نکته عینک و ریش: ${templeGlassesTipFa}` : null,
    `چی نزن: ${tailoredDontDoFa}`,
  ].filter(Boolean);

  return {
    item,
    score: total,
    breakdown: { balance, physical, micro, vibe, penalty },
    tailoredActionFa,
    tailoredDontDoFa,
    templeGlassesTipFa,
    matchLabelFa,
    barberCopyText: barberCopyParts.join(" | "),
  };
}

/**
 * Computes safe eyewear temple code range: Lens □ Bridge – Temple
 * Snaps cleanly when user enters their currentGlassesCode (e.g. "52 19 140").
 */
export function computeTempleCodeRange(ctx: EffectiveStylistContext): string {
  if (ctx.isChild) return "40–46 □ 14–16 – 120–130";

  if (ctx.currentGlassesCode) {
    const nums = ctx.currentGlassesCode.match(/\d{2,3}/g);
    if (nums && nums.length >= 2) {
      const lens = Number(nums[0]);
      const bridge = Number(nums[1]);
      if (lens >= 38 && lens <= 64 && bridge >= 12 && bridge <= 26) {
        const temple = nums[2] ? Number(nums[2]) : 142;
        return `${Math.max(40, lens - 1)}–${Math.min(62, lens + 1)} □ ${Math.max(13, bridge - 1)}–${Math.min(24, bridge + 1)} – ${temple - 2}–${temple + 3}`;
      }
    }
  }

  const lensRange =
    ctx.faceScale === "petite"
      ? "46–50"
      : ctx.faceScale === "broad"
        ? "53–56"
        : ctx.eyeSize === "small"
          ? "48–51"
          : "50–53";

  const bridgeRange =
    ctx.eyeSpacing === "close" || ctx.noseToEyeSpacing === "wide"
      ? "18–20"
      : ctx.eyeSpacing === "wide"
        ? "14–16"
        : "16–18";

  const templeRange = ctx.faceScale === "petite" ? "135–140" : ctx.faceScale === "broad" ? "145–150" : "140–145";
  return `${lensRange} □ ${bridgeRange} – ${templeRange}`;
}

/**
 * Deterministic Phase 3 Scorer — Beard & Mustache (Men Only)
 * 40% BalanceGoals/Shape + 30% beardPattern/density + 20% philtrum/mouth/chin + 10% ease
 */
export function scoreBeardForContext(
  item: BeardStyleCatalogItem,
  ctx: EffectiveStylistContext
): ScoredBeardResult {
  let balance = 22;
  if (item.bestFor.includes(ctx.shape)) {
    balance = Math.max(28, 33 - item.bestFor.indexOf(ctx.shape) * 2);
  } else if (item.goodFor.includes(ctx.shape)) {
    balance = 24;
  } else if (item.avoidFor.includes(ctx.shape)) {
    balance = 9;
  }
  balance += Math.min(7, item.solvesGoals.filter((g) => ctx.goals.includes(g)).length * 4);
  balance -= item.conflictsWithGoals.filter((g) => ctx.goals.includes(g)).length * 10;
  balance = Math.max(4, Math.min(40, balance));

  // Physical beard growth pattern (CRITICAL for confidence!)
  let physical = 24;
  let penalty = 0;
  if (ctx.beardPattern === "patchy_cheeks" || ctx.beardPattern === "unconnected" || ctx.beardPattern === "sparse") {
    if (item.allowedPatterns?.includes(ctx.beardPattern)) {
      physical = 29;
    } else if (item.categoryId === "b_full_long" || item.categoryId === "b_short_urban") {
      physical = 6;
      penalty += 22;
    } else if (item.key === "heavy_stubble") {
      physical = 12;
      penalty += 12;
    }
  } else if (item.densityNeeded === "high" && item.categoryId === "b_full_long") {
    physical = 28;
  }

  // Micro features: philtrum, mouthToNose, receding chin
  let micro = 13;
  let mustacheTipFa: string | undefined;
  if (ctx.philtrumRatio === "long") {
    if (["beardstache", "chevron_mustache", "handlebar_mustache"].includes(item.key)) micro += 5;
    if (item.key === "pencil_mustache") penalty += 10;
    mustacheTipFa = "لازمه سبیلت رو کمی پرتر بذاری (روی مرز بالایی لب) تا فاصله بینی تا لبت متعادل‌تر دیده بشه.";
  } else if (ctx.philtrumRatio === "short") {
    if (item.key === "pencil_mustache") micro += 5;
    if (item.key === "chevron_mustache") penalty += 8;
    mustacheTipFa = "فاصله بینی تا لبت جمع‌وجوره؛ سبیل باریک یا هم‌قد ریش صورتت رو مرتب‌تر نگه می‌داره.";
  }
  if (ctx.mouthToNoseRatio === "narrow") {
    mustacheTipFa = (mustacheTipFa ? mustacheTipFa + " " : "") + "عرض سبیل یا ریش بزی رو دقیقاً هم‌راستای گوشه لبت تموم کن.";
  }
  if (ctx.chinProjection === "receding" && item.solvesGoals.includes("lengthen_lower_third")) {
    micro += 4;
  }
  micro = Math.max(4, Math.min(20, micro));

  const vibe = item.maintenanceScore === 1 ? 8 : item.maintenanceScore === 2 ? 7 : 6;
  const total = Math.max(18, Math.min(96, Math.round(balance + physical + micro + vibe - penalty)));

  let matchLabelFa = "جایگزین مناسب";
  if (total >= 86) matchLabelFa = "انتخاب اول شما";
  else if (total >= 74) matchLabelFa = "بسیار هماهنگ";
  else if (total < 55) matchLabelFa = "پیشنهاد نمی‌شود";

  const chinAdj = ctx.chinProjection === "receding" ? " (چانه ۴ تا ۶ میل بیشتر برای نیم‌رخ)" : "";
  const tailoredActionFa =
    `${item.description} گونه: ${item.cheeksMm} · چانه: ${item.chinMm}${chinAdj}.` +
    (ctx.beardPattern !== "full_even" && item.allowedPatterns?.includes(ctx.beardPattern)
      ? " روی الگوی رشد فعلیت خیلی تمیز و هدفمند درمیاد."
      : "");

  return {
    item,
    score: total,
    tailoredActionFa,
    tailoredDontDoFa: item.dontDoFa,
    mustacheTipFa,
    matchLabelFa,
    barberCopyText: `مدل ریش ${item.nameFa} (${item.englishName}) | گونه: ${item.cheeksMm} | چانه: ${item.chinMm} | خط گردن: ${item.neckLineRule} | چی نزن: ${item.dontDoFa}`,
  };
}

/**
 * Deterministic Phase 4 Scorer — Eyewear with Brow Width, Eye Size, Inter-Brow, Nose-to-Eye, Rx, Bridge & Conflict Priority
 */
export function scoreGlassesForContext(
  item: GlassesStyleCatalogItem,
  ctx: EffectiveStylistContext
): ScoredGlassesResult {
  let balance = 22;
  if (item.bestFor.includes(ctx.shape)) {
    balance = Math.max(28, 33 - item.bestFor.indexOf(ctx.shape) * 2);
  } else if (item.goodFor.includes(ctx.shape)) {
    balance = 24;
  } else if (item.avoidFor.includes(ctx.shape)) {
    balance = 9;
  }
  balance += Math.min(7, item.solvesGoals.filter((g) => ctx.goals.includes(g)).length * 4);
  balance -= item.conflictsWithGoals.filter((g) => ctx.goals.includes(g)).length * 9;
  balance = Math.max(4, Math.min(40, balance));

  // Eyebrow width -> Frame thickness + Conflict Resolution (short forehead + thick brow)
  let physical = 22;
  let penalty = 0;
  let browThicknessTipFa = "ضخامت متوسط (۲ تا ۳.۵ mm) هم‌راستای قوس ابرو.";

  if (ctx.foreheadHeight === "short" && ctx.browWidth === "thick") {
    // Layer C Rule #3: vertical thirds beat raw brow width!
    if (item.materialCategory === "rimless" || item.materialCategory === "metal" || item.visualWeight === "light") {
      physical = 29;
    } else if (item.visualWeight === "bold") {
      penalty += 14;
    }
    browThicknessTipFa = "چون هم پیشانیت کوتاه‌تره هم ابروت پره، فریم فلزی ظریف یا شفاف بردار تا بالای صورتت شلوغ نشه.";
  } else if (ctx.browWidth === "thin") {
    if (item.browFit.includes("thin")) physical = 28;
    else penalty += 8;
    browThicknessTipFa = "چون ابروهات ظریفن، فریم ظریف فلزی یا شفاف (۱ تا ۲ mm) ابروت رو محو نمی‌کنه.";
  } else if (ctx.browWidth === "thick") {
    if (item.browFit.includes("thick")) physical = 28;
    else penalty += 6;
    browThicknessTipFa = "چون ابروهات پر و قوین، فریم متوسط تا پهن (۳ تا ۴.۵ mm) کنار ابروت گم نمیشه.";
  }

  // Micro features: eyeSize, interBrow, noseToEye, high_rx, low bridge
  let micro = 13;
  if (ctx.eyeSize === "small" && item.avoidSmallEyes) penalty += 14;
  if (ctx.eyeSize === "small" && item.visualWeight === "light") micro += 3;
  if (ctx.eyeSize === "large" && item.avoidLargeEyes) penalty += 14;
  if (ctx.wearsRxGlasses === "high_rx" && item.avoidHighRx) penalty += 18;
  if (ctx.noseBridge === "low" && item.supportsLowBridge) micro += 4;
  if (ctx.interBrowSpacing === "close" && item.visualWeight === "bold") penalty += 8;
  if (ctx.noseToEyeSpacing === "wide" && item.key === "panto") micro += 4;
  if (ctx.noseLengthRatio === "long" && (item.key === "panto" || item.key === "double_bridge_browline" || item.key === "aviator")) micro += 3;
  micro = Math.max(4, Math.min(20, micro));

  // Gender priority (10%)
  let vibe = 6;
  if (ctx.gender === "female") vibe = item.genderPriority === "female" ? 10 : item.genderPriority === "unisex" ? 8 : 4;
  else vibe = item.genderPriority === "male" ? 10 : item.genderPriority === "unisex" ? 8 : 5;

  const total = Math.max(18, Math.min(96, Math.round(balance + physical + micro + vibe - penalty)));

  let matchLabelFa = "جایگزین مناسب";
  if (total >= 86) matchLabelFa = "انتخاب اول شما";
  else if (total >= 74) matchLabelFa = "بسیار هماهنگ";
  else if (total < 55) matchLabelFa = "پیشنهاد نمی‌شود";

  const bridgeParts: string[] = [];
  if (ctx.noseToEyeSpacing === "wide") {
    bridgeParts.push("پل کی‌هول یا فلزی سبک انتخاب کن تا وسط صورتت متعادل و باز بمونه.");
  } else if (ctx.eyeSpacing === "close") {
    bridgeParts.push("پل کمی بازتر (۱۸ تا ۲۰ mm) بین چشمات فضا میده.");
  } else if (ctx.eyeSpacing === "wide") {
    bridgeParts.push("پل جمع‌تر (۱۴ تا ۱۶ mm) نگاه رو وسط صورت متمرکز نگه می‌داره.");
  }
  if (ctx.interBrowSpacing === "close") {
    bridgeParts.push("از پل خیلی ضخیم و تیره دوری کن.");
  }
  if (ctx.noseBridge === "low") {
    bridgeParts.push("حتماً پد بینی قابل‌تنظیم داشته باشه تا سر نخوره.");
  }
  const bridgeTipFa = bridgeParts.join(" ") || "پل استاندارد ۱۶ تا ۱۸ میلی‌متر کاملاً برات مناسبه.";

  const templeCodeRange = computeTempleCodeRange(ctx);
  const mirrorChecksFa = [
    "خط بالای فریم هم‌راستا یا کمی پایین‌تر از خط ابروت باشد.",
    "چشم‌ها نزدیک مرکز هر شیشه قرار بگیرند.",
    "موقع لبخند زدن، پایین فریم روی گونه‌ها ننشیند.",
  ];

  return {
    item,
    score: total,
    templeCodeRange,
    tailoredActionFa: `${item.description} ${browThicknessTipFa}`,
    tailoredDontDoFa: item.dontDoFa,
    bridgeTipFa,
    browThicknessTipFa,
    mirrorChecksFa,
    matchLabelFa,
    opticianCopyText: `فریم ${item.nameFa} (${item.englishName}) | کد داخل دسته: ${templeCodeRange} | ضخامت: ${item.rimThicknessMm} | ${bridgeTipFa} | چی نخر: ${item.dontDoFa}`,
  };
}

/**
 * Layer C Ensemble Harmony Resolver — checks visual weight budget across Hair + Beard + Glasses!
 * Prevents bold beard + bold glasses collision by cleanly promoting the top light/medium alternative.
 */
export function resolveGlassesWithEnsembleHarmony(
  rankedGlasses: ScoredGlassesResult[],
  topBeard: ScoredBeardResult | null,
  topHair: ScoredHairstyleResult | null
): { top: ScoredGlassesResult | null; noteFa?: string } {
  if (rankedGlasses.length === 0) return { top: null };
  const first = rankedGlasses[0];
  const beardBold = topBeard?.item.visualWeight === "bold";
  const hairBold = topHair?.item.visualWeight === "bold";

  if (first.item.visualWeight === "bold" && (beardBold || hairBold)) {
    const calmer = rankedGlasses.find((g, idx) => idx > 0 && g.item.visualWeight !== "bold" && g.score >= first.score - 14);
    if (calmer) {
      return {
        top: { ...calmer, harmonyShifted: true },
        noteFa: beardBold
          ? "چون ریش انتخابیت پر و قویه، عینک رو یه پله سبک‌تر چیدیم تا صورتت شلوغ نشه."
          : "برای اینکه کنار مدل موی پرقدرتت فضا باز بمونه، فریم سبک‌تر و متعادل‌تر پیشنهاد شد.",
      };
    }
  }
  return { top: first };
}
