export type FaceShapeId =
  | "oval"
  | "round"
  | "square"
  | "oblong"
  | "heart"
  | "diamond"
  | "triangle";

export type StylePreference = "neutral" | "female" | "male";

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
  | "heavy_stubble"
  | "short_boxed"
  | "corporate_full"
  | "ducktail"
  | "balbo"
  | "van_dyke"
  | "full_goatee"
  | "garibaldi"
  | "anchor"
  | "verdi";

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
  | "wayfarer"
  | "browline"
  | "aviator"
  | "round_classic"
  | "cat_eye"
  | "geometric_hex"
  | "oval_slim"
  | "oversized_square"
  | "rimless";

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
