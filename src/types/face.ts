export type FaceShapeId =
  | "oval"
  | "round"
  | "square"
  | "oblong"
  | "heart"
  | "diamond"
  | "triangle";

export type StylePreference = "neutral" | "female" | "male";

export type UserGender = "male" | "female";

export type HairTextureType =
  | "spiky_1c"
  | "straight_1ab"
  | "wavy_2"
  | "loose_curl_3a"
  | "tight_curl_3bc"
  | "coily_4";

export type HairDensityType = "low" | "medium" | "high";
export type ForeheadHeightType = "short" | "balanced" | "tall";
export type TempleRecessionType = "none" | "mild" | "noticeable";
export type CowlickFrontType = "flat" | "upward_swirl";
export type BeardPatternType = "full_even" | "patchy_cheeks" | "unconnected" | "sparse" | "none";
export type BrowWidthType = "thin" | "medium" | "thick";
export type BrowArchType = "flat" | "soft_arch" | "high_arch";
export type SpacingLevel = "close" | "balanced" | "wide";
export type ThirdLevel = "short" | "balanced" | "long";
export type EyeSizeLevel = "small" | "balanced" | "large";
export type NoseToEyeLevel = "narrow" | "balanced" | "wide";
export type FaceScaleLevel = "petite" | "medium" | "broad";
export type NeckLengthType = "short" | "medium" | "long";
export type NoseBridgeType = "low" | "medium" | "high";
export type ChinProjectionType = "receding" | "neutral" | "prominent";
export type RxLevelType = "no" | "light_rx" | "high_rx";
export type HijabStyleType = "none" | "open_front" | "full_frame";
export type VisualWeight = "light" | "medium" | "bold";

export type BalanceGoal =
  | "shorten_upper_third"
  | "lengthen_upper_third"
  | "lengthen_lower_third"
  | "shorten_lower_third"
  | "break_long_midface"
  | "add_side_width"
  | "soften_jaw_angles"
  | "define_jaw_angles";

export interface ActionBrief {
  nameEn: string;
  dontDoFa: string;
  lengthRangeOrAnchorFa?: string;
  sideFadeOrGuardFa?: string;
  textureTechniqueFa?: string;
  cheekMmRange?: string;
  chinMmRange?: string;
  necklineRuleFa?: string;
  growthDurationFa?: string;
  templeCodeRange?: string;
  rimThicknessMm?: string;
  bridgeTypeFa?: string;
  mirrorChecksFa?: string[];
}

export interface MicroFacialRatios {
  eyeSpacing: SpacingLevel;
  eyeSpacingValue: number;
  eyeSize: EyeSizeLevel;
  eyeSizeValue: number;
  browArch: BrowArchType;
  interBrowSpacing: SpacingLevel;
  noseToEyeSpacing: NoseToEyeLevel;
  noseLengthRatio: ThirdLevel;
  philtrumRatio: ThirdLevel;
  mouthToNoseRatio: NoseToEyeLevel;
  faceScale: FaceScaleLevel;
  midfaceLevel: ThirdLevel;
  lowerThirdLevel: ThirdLevel;
  balanceGoals: BalanceGoal[];
}

export interface StructuredAiTraits {
  foreheadHeight?: ForeheadHeightType;
  observedHairTexture?: HairTextureType | "unknown";
  hairDensity?: HairDensityType;
  browWidth?: BrowWidthType;
  templeRecession?: TempleRecessionType;
  beardPattern?: BeardPatternType;
  naturalStrengthFa?: string;
}

export interface UserProfile {
  name: string;
  age: number;
  gender: UserGender;
  phone?: string;
  hairTexture?: HairTextureType;
  hairDensity?: HairDensityType;
  foreheadHeight?: ForeheadHeightType;
  templeRecession?: TempleRecessionType;
  cowlickFront?: CowlickFrontType;
  beardPattern?: BeardPatternType;
  browWidth?: BrowWidthType;
  currentGlassesCode?: string;
  wearsRxGlasses?: RxLevelType;
  noseBridge?: NoseBridgeType;
  chinProjection?: ChinProjectionType;
  neckLength?: NeckLengthType;
  hijabStyle?: HijabStyleType;
}

export function isChildUser(profile: UserProfile | null | undefined): boolean {
  return Boolean(profile && profile.age > 0 && profile.age < 14);
}

export interface NormalizedPoint {
  x: number;
  y: number;
  z?: number;
}

export interface LandmarkKeypoints {
  foreheadTop: NormalizedPoint;
  hairlineEst: NormalizedPoint;
  chinBottom: NormalizedPoint;
  foreheadLeft: NormalizedPoint;
  foreheadRight: NormalizedPoint;
  cheekLeft: NormalizedPoint;
  cheekRight: NormalizedPoint;
  jawLeft: NormalizedPoint;
  jawRight: NormalizedPoint;
  chinLeft: NormalizedPoint;
  chinRight: NormalizedPoint;
  noseTip: NormalizedPoint;
  glabella: NormalizedPoint;
  subnasale: NormalizedPoint;
  contour: NormalizedPoint[];
}

export interface FacialMetrics {
  /** Face length (estimated hairline to chin) divided by bizygomatic cheekbone width */
  lengthToWidthRatio: number;
  /** Forehead width divided by cheekbone width */
  foreheadToCheekRatio: number;
  /** Bigonial jawline width divided by cheekbone width */
  jawToCheekRatio: number;
  /** Bigonial jawline width divided by forehead width */
  jawToForeheadRatio: number;
  /** Chin taper width divided by jaw width (lower = sharper/more pointed chin) */
  chinTaperRatio: number;
  /** Average gonial jaw angle in degrees (sharper ~115-124°, softer/rounder >132°) */
  jawAngleDeg: number;
  /** Facial thirds balance percentages [upper, middle, lower] */
  facialThirds: [number, number, number];
  /** Relative horizontal width bars normalized to widest measurement (0-100) */
  widthProfile: {
    forehead: number;
    cheekbones: number;
    jawline: number;
    chin: number;
  };
  /** Optional derived neoclassical micro-ratios & balance goals */
  microRatios?: MicroFacialRatios;
  /** Number of averaged frames used for measurement stability */
  samplesAveraged: number;
  /** Capture pose quality metrics */
  pose: {
    yawDeg: number;
    rollDeg: number;
    pitchDeg: number;
    lightingScore: number;
  };
}

export interface ShapeScore {
  shape: FaceShapeId;
  score: number;
}

export interface GeometricAssessment {
  primaryShape: FaceShapeId;
  secondaryShape: FaceShapeId | null;
  confidence: number;
  scores: ShapeScore[];
  metrics: FacialMetrics;
  keypoints: LandmarkKeypoints;
}

export interface StylingGuide {
  hairstylesGood: string[];
  hairstylesAvoid: string[];
  glasses: string[];
  groomingOrMakeup: string[];
  necklines: string[];
}

export type BeardStyleKey =
  | "clean_shaven"
  | "shadow_stubble"
  | "light_stubble"
  | "medium_stubble"
  | "heavy_stubble"
  | "short_boxed"
  | "fade_boxed"
  | "low_cheek_boxed"
  | "tapered_short"
  | "corporate_short"
  | "corporate_full"
  | "ducktail"
  | "hollywoodian"
  | "imperial_full"
  | "bandholz"
  | "garibaldi"
  | "verdi"
  | "balbo"
  | "van_dyke"
  | "full_goatee"
  | "extended_goatee"
  | "petite_goatee"
  | "anchor"
  | "chin_strap"
  | "chin_curtain"
  | "beardstache"
  | "chevron_mustache"
  | "handlebar_mustache"
  | "pencil_mustache"
  | "mutton_chops";

export interface AiBeardRecommendation {
  name: string;
  styleKey: BeardStyleKey;
  matchPercent: number;
  whyItWorks: string;
  trimSpec: string;
  cheekAndNeckLine: string;
}

export interface AiBeardGuide {
  recommendedBeards: AiBeardRecommendation[];
  avoidBeards: {
    name: string;
    reason: string;
  }[];
  barberSummary: string;
}

export type GlassesFrameKey =
  | "rectangular"
  | "slim_rect"
  | "classic_square"
  | "half_rim_rect"
  | "oversized_square"
  | "shield_sport"
  | "wayfarer"
  | "new_wayfarer"
  | "d_frame"
  | "wellington"
  | "horn_rimmed"
  | "panto"
  | "browline"
  | "club_round"
  | "semi_rimless_metal"
  | "double_bridge_browline"
  | "round_classic"
  | "oversized_round"
  | "micro_round"
  | "oval_slim"
  | "oval_acetate"
  | "cat_eye"
  | "soft_cat_eye"
  | "butterfly"
  | "geometric_hex"
  | "rimless"
  | "aviator"
  | "navigator"
  | "caravan";

export type HairStyleKey =
  | "textured_crop"
  | "buzz_fade"
  | "crew_cut"
  | "ivy_league"
  | "high_and_tight"
  | "skin_fade_short"
  | "french_crop"
  | "edgar_crop"
  | "two_block"
  | "side_part"
  | "quiff"
  | "pompadour"
  | "slick_back"
  | "faux_hawk"
  | "curtains_middle"
  | "messy_fringe"
  | "medium_layered_m"
  | "curly_taper"
  | "curly_fringe"
  | "afro_taper"
  | "pixie_textured"
  | "bixie"
  | "classic_bob"
  | "french_bob"
  | "a_line_bob"
  | "lob_layered"
  | "curtain_bangs"
  | "soft_waves_long"
  | "side_swept_bangs"
  | "shoulder_shag"
  | "wolf_cut"
  | "butterfly_mid"
  | "face_framing_long"
  | "curly_layers_round"
  | "u_v_shape_long"
  | "sleek_ponytail"
  | "low_bun"
  | "half_up"
  | "child_classic_short"
  | "child_soft_taper"
  | "child_light_bangs"
  | "child_comfy_bob"
  | "child_braid_pony";

export interface AiGlassesRecommendation {
  name: string;
  frameKey: GlassesFrameKey;
  matchPercent: number;
  usageType: "طبی" | "آفتابی" | "طبی و آفتابی";
  whyItWorks: string;
  sizeAndBridgeTip: string;
}

export interface AiGlassesGuide {
  recommendedFrames: AiGlassesRecommendation[];
  avoidFrames: {
    name: string;
    reason: string;
  }[];
  opticianSummary: string;
}

export interface AiFaceAnalysis {
  primaryShape: FaceShapeId;
  secondaryShape: FaceShapeId | "none";
  confidence: number;
  shapeScores: ShapeScore[];
  hairlineObserved: string;
  summary: string;
  keyTraits: {
    label: string;
    detail: string;
  }[];
  styling: StylingGuide;
  beardGuide?: AiBeardGuide;
  glassesGuide?: AiGlassesGuide;
  structuredTraits?: StructuredAiTraits;
  photoQualityNote: string;
}

export interface SavedScanRecord {
  id: string;
  createdAt: string;
  thumbnailDataUrl: string;
  stylePreference: StylePreference;
  geometric: GeometricAssessment | null;
  aiAnalysis: AiFaceAnalysis | null;
  finalShape: FaceShapeId;
  finalConfidence: number;
}

export interface PoseAlignmentStatus {
  faceDetected: boolean;
  isStraightYaw: boolean;
  isLevelRoll: boolean;
  isLevelPitch: boolean;
  isGoodDistance: boolean;
  isCentered: boolean;
  isGoodLighting: boolean;
  allReady: boolean;
  yawDeg: number;
  rollDeg: number;
  pitchDeg: number;
  faceWidthRatio: number;
  lightingScore: number;
  primaryHint: string;
}
