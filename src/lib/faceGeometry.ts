import {
  BalanceGoal,
  BrowArchType,
  EyeSizeLevel,
  FaceScaleLevel,
  FaceShapeId,
  FacialMetrics,
  GeometricAssessment,
  LandmarkKeypoints,
  MicroFacialRatios,
  NormalizedPoint,
  NoseToEyeLevel,
  PoseAlignmentStatus,
  ShapeScore,
  SpacingLevel,
  ThirdLevel,
} from "../types/face";

// Canonical MediaPipe FaceMesh 468-point contour indices (clockwise)
const FACE_OVAL_INDICES = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378,
  400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21,
  54, 103, 67, 109,
];

interface Vec2 {
  x: number;
  y: number;
}

function toPixel(pt: NormalizedPoint, width: number, height: number): Vec2 {
  return { x: pt.x * width, y: pt.y * height };
}

function dist2D(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function midpoint(a: NormalizedPoint, b: NormalizedPoint): NormalizedPoint {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: ((a.z ?? 0) + (b.z ?? 0)) / 2,
  };
}

/** Computes interior angle at vertex B formed by segments BA and BC in degrees */
function angleAtVertexDeg(a: Vec2, b: Vec2, c: Vec2): number {
  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 < 1e-4 || mag2 < 1e-4) return 130;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (mag1 * mag2)));
  return (Math.acos(cos) * 180) / Math.PI;
}

/**
 * Extracts yaw, pitch, roll in degrees from MediaPipe's 4x4 facial transformation matrix
 * or falls back to landmark geometry if matrix is unavailable.
 */
export function extractHeadPose(
  landmarks: NormalizedPoint[],
  width: number,
  height: number,
  matrixData?: Float32Array | number[] | null
): { yawDeg: number; pitchDeg: number; rollDeg: number } {
  if (matrixData && matrixData.length >= 16) {
    // Column-major or row-major rotation matrix extraction
    // MediaPipe FaceLandmarker returns row-major 4x4 transformation matrix
    const r00 = matrixData[0];
    const r10 = matrixData[4];
    const r20 = matrixData[8];
    const r21 = matrixData[9];
    const r22 = matrixData[10];

    const sy = Math.hypot(r00, r10);
    let pitchRad: number;
    let yawRad: number;
    let rollRad: number;

    if (sy > 1e-6) {
      pitchRad = Math.atan2(r21, r22);
      yawRad = Math.atan2(-r20, sy);
      rollRad = Math.atan2(r10, r00);
    } else {
      pitchRad = Math.atan2(-matrixData[6], matrixData[5]);
      yawRad = Math.atan2(-r20, sy);
      rollRad = 0;
    }

    return {
      yawDeg: (yawRad * 180) / Math.PI,
      pitchDeg: (pitchRad * 180) / Math.PI,
      rollDeg: (rollRad * 180) / Math.PI,
    };
  }

  // Geometric fallback in isotropic pixel space
  const leftEye = toPixel(landmarks[33], width, height);
  const rightEye = toPixel(landmarks[263], width, height);
  const nose = toPixel(landmarks[1], width, height);
  const cheekL = toPixel(landmarks[234], width, height);
  const cheekR = toPixel(landmarks[454], width, height);
  const forehead = toPixel(landmarks[10], width, height);
  const chin = toPixel(landmarks[152], width, height);

  const rollDeg = (Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x) * 180) / Math.PI;
  const distLeft = dist2D(nose, cheekL);
  const distRight = dist2D(nose, cheekR);
  const yawDeg = ((distLeft - distRight) / Math.max(1, distLeft + distRight)) * 85;

  const eyeMidY = (leftEye.y + rightEye.y) / 2;
  const totalH = Math.max(1, chin.y - forehead.y);
  const noseOffsetRatio = (nose.y - eyeMidY) / totalH;
  const pitchDeg = (noseOffsetRatio - 0.25) * 90;

  return { yawDeg, pitchDeg, rollDeg };
}

// Aspect-invariant face-width / short-frame-side ratios targeting ~60–90 cm (ideal ~70 cm arm's-length selfie)
export const MIN_FACE_DISTANCE_RATIO = 0.14;
export const MAX_FACE_DISTANCE_RATIO = 0.34;

/**
 * Evaluates live camera pose, framing, distance, and lighting readiness
 * so the user captures a distortion-free frontal portrait (~70 cm selfie distance).
 */
export function evaluatePoseAlignment(
  landmarks: NormalizedPoint[] | null,
  width: number,
  height: number,
  lightingScore: number,
  matrixData?: Float32Array | number[] | null
): PoseAlignmentStatus {
  if (!landmarks || landmarks.length < 468) {
    return {
      faceDetected: false,
      isStraightYaw: false,
      isLevelRoll: false,
      isLevelPitch: false,
      isGoodDistance: false,
      isCentered: false,
      isGoodLighting: lightingScore >= 45,
      allReady: false,
      yawDeg: 0,
      rollDeg: 0,
      pitchDeg: 0,
      faceWidthRatio: 0,
      lightingScore,
      primaryHint: "چهره خود را در فاصله حدود ۷۰ سانت داخل کادر بیضی قرار دهید",
    };
  }

  const { yawDeg, pitchDeg, rollDeg } = extractHeadPose(landmarks, width, height, matrixData);

  const cheekL = landmarks[234];
  const cheekR = landmarks[454];
  const top = landmarks[10];
  const chin = landmarks[152];

  const shortSide = Math.max(1, Math.min(width || 1, height || 1));
  const faceWidthPx = Math.hypot((cheekR.x - cheekL.x) * (width || 1), (cheekR.y - cheekL.y) * (height || 1));
  const faceWidthRatio = faceWidthPx / shortSide;
  const centerX = (cheekL.x + cheekR.x) / 2;
  const centerY = (top.y + chin.y) / 2;

  const isStraightYaw = Math.abs(yawDeg) <= 8.5;
  const isLevelRoll = Math.abs(rollDeg) <= 6.5;
  const isLevelPitch = Math.abs(pitchDeg) <= 11;
  const isGoodDistance =
    faceWidthRatio >= MIN_FACE_DISTANCE_RATIO && faceWidthRatio <= MAX_FACE_DISTANCE_RATIO;
  const isCentered = Math.abs(centerX - 0.5) <= 0.17 && Math.abs(centerY - 0.48) <= 0.18;
  const isGoodLighting = lightingScore >= 45;

  let primaryHint = "موقعیت عالی است — ثابت بمانید";
  if (!isGoodDistance) {
    primaryHint =
      faceWidthRatio < MIN_FACE_DISTANCE_RATIO
        ? "کمی به دوربین نزدیک‌تر شوید (حدود ۷۰ سانت)"
        : "دست را کمی دورتر ببرید (حدود ۷۰ سانت تا چهره موج‌دار نشود)";
  } else if (!isCentered) {
    primaryHint = "چهره را در مرکز کادر بیضی قرار دهید";
  } else if (!isStraightYaw) {
    primaryHint = "کاملاً مستقیم به لنز دوربین نگاه کنید";
  } else if (!isLevelRoll) {
    primaryHint = "سر خود را صاف و بدون کجی نگه دارید";
  } else if (!isLevelPitch) {
    primaryHint = pitchDeg > 0 ? "چانه را کمی بالاتر بیاورید" : "چانه را کمی پایین‌تر بیاورید";
  } else if (!isGoodLighting) {
    primaryHint = "نور محیط کم است — رو به منبع نور قرار بگیرید";
  }

  const allReady =
    isStraightYaw && isLevelRoll && isLevelPitch && isGoodDistance && isCentered && isGoodLighting;

  return {
    faceDetected: true,
    isStraightYaw,
    isLevelRoll,
    isLevelPitch,
    isGoodDistance,
    isCentered,
    isGoodLighting,
    allReady,
    yawDeg,
    rollDeg,
    pitchDeg,
    faceWidthRatio,
    lightingScore,
    primaryHint,
  };
}

/**
 * Averages multiple consecutive landmark frames to eliminate jitter and
 * produce sub-pixel stable anthropometric measurements.
 */
export function averageLandmarks(frames: NormalizedPoint[][]): NormalizedPoint[] {
  if (frames.length === 0) return [];
  if (frames.length === 1) return frames[0];

  const count = frames[0].length;
  const result: NormalizedPoint[] = new Array(count);

  for (let i = 0; i < count; i++) {
    let sx = 0;
    let sy = 0;
    let sz = 0;
    for (let f = 0; f < frames.length; f++) {
      const pt = frames[f][i];
      sx += pt.x;
      sy += pt.y;
      sz += pt.z ?? 0;
    }
    result[i] = {
      x: sx / frames.length,
      y: sy / frames.length,
      z: sz / frames.length,
    };
  }
  return result;
}

/**
 * Extracts key anthropometric landmarks in normalized coordinates for drawing calipers.
 */
export function extractKeypoints(landmarks: NormalizedPoint[]): LandmarkKeypoints {
  const foreheadTop = landmarks[10];
  const chinBottom = landmarks[152];
  const glabella = landmarks[9];
  const subnasale = landmarks[2];
  const noseTip = landmarks[1];

  // Anatomical trichion (hairline) sits ~13% above landmark 10 along the chin->forehead axis
  const axisX = foreheadTop.x - chinBottom.x;
  const axisY = foreheadTop.y - chinBottom.y;
  const hairlineEst: NormalizedPoint = {
    x: foreheadTop.x + axisX * 0.135,
    y: Math.max(0.01, foreheadTop.y + axisY * 0.135),
    z: foreheadTop.z,
  };

  // Forehead frontotemporal width (blend of upper-lateral temple points 54/21 and 284/251)
  const foreheadLeft = midpoint(landmarks[54], landmarks[21]);
  const foreheadRight = midpoint(landmarks[284], landmarks[251]);

  // Bizygomatic cheekbone width (outer zygion points 234/93 and 454/323)
  const cheekLeft = midpoint(landmarks[234], landmarks[93]);
  const cheekRight = midpoint(landmarks[454], landmarks[323]);

  // Bigonial jawline width (mandibular gonion corners 172/58 and 397/288)
  const jawLeft = midpoint(landmarks[172], landmarks[58]);
  const jawRight = midpoint(landmarks[397], landmarks[288]);

  // Chin width near parasymphysis (149/176 and 378/400)
  const chinLeft = midpoint(landmarks[149], landmarks[176]);
  const chinRight = midpoint(landmarks[378], landmarks[400]);

  const contour = FACE_OVAL_INDICES.map((idx) => landmarks[idx]);

  return {
    foreheadTop,
    hairlineEst,
    chinBottom,
    foreheadLeft,
    foreheadRight,
    cheekLeft,
    cheekRight,
    jawLeft,
    jawRight,
    chinLeft,
    chinRight,
    noseTip,
    glabella,
    subnasale,
    contour,
  };
}

function gaussianScore(value: number, ideal: number, sigma: number): number {
  const diff = (value - ideal) / sigma;
  return Math.exp(-0.5 * diff * diff);
}

/**
 * Full isotropic anthropometric classification across 7 canonical face shapes.
 */
export function analyzeFaceGeometry(
  landmarks: NormalizedPoint[],
  width: number,
  height: number,
  pose: { yawDeg: number; rollDeg: number; pitchDeg: number; lightingScore: number },
  samplesAveraged = 1
): GeometricAssessment {
  const kp = extractKeypoints(landmarks);

  const pHairline = toPixel(kp.hairlineEst, width, height);
  const pChin = toPixel(kp.chinBottom, width, height);
  const pGlabella = toPixel(kp.glabella, width, height);
  const pSubnasale = toPixel(kp.subnasale, width, height);

  const pForeheadL = toPixel(kp.foreheadLeft, width, height);
  const pForeheadR = toPixel(kp.foreheadRight, width, height);
  const pCheekL = toPixel(kp.cheekLeft, width, height);
  const pCheekR = toPixel(kp.cheekRight, width, height);
  const pJawL = toPixel(kp.jawLeft, width, height);
  const pJawR = toPixel(kp.jawRight, width, height);
  const pChinL = toPixel(kp.chinLeft, width, height);
  const pChinR = toPixel(kp.chinRight, width, height);

  const faceLength = dist2D(pHairline, pChin);
  const foreheadWidth = dist2D(pForeheadL, pForeheadR);
  const cheekWidth = Math.max(1, dist2D(pCheekL, pCheekR));
  const jawWidth = dist2D(pJawL, pJawR);
  const chinWidth = dist2D(pChinL, pChinR);

  // Subtle yaw cosine compensation for horizontal widths (for small residual yaw < 12 deg)
  const yawRad = (Math.min(18, Math.abs(pose.yawDeg)) * Math.PI) / 180;
  const yawComp = Math.max(0.92, Math.cos(yawRad));
  const adjCheekW = cheekWidth / yawComp;
  const adjForeheadW = foreheadWidth / yawComp;
  const adjJawW = jawWidth / yawComp;
  const adjChinW = chinWidth / yawComp;

  const lengthToWidthRatio = faceLength / adjCheekW;
  const foreheadToCheekRatio = adjForeheadW / adjCheekW;
  const jawToCheekRatio = adjJawW / adjCheekW;
  const jawToForeheadRatio = adjJawW / Math.max(1, adjForeheadW);
  const chinTaperRatio = adjChinW / Math.max(1, adjJawW);

  // Gonial jaw angle averaged across left and right mandibular contours
  const leftJawAngle = angleAtVertexDeg(pCheekL, pJawL, pChin);
  const rightJawAngle = angleAtVertexDeg(pCheekR, pJawR, pChin);
  const jawAngleDeg = (leftJawAngle + rightJawAngle) / 2;

  // Facial thirds balance (upper: hairline->glabella, middle: glabella->subnasale, lower: subnasale->menton)
  const upperThird = dist2D(pHairline, pGlabella);
  const midThird = dist2D(pGlabella, pSubnasale);
  const lowerThird = dist2D(pSubnasale, pChin);
  const sumThirds = Math.max(1, upperThird + midThird + lowerThird);
  const facialThirds: [number, number, number] = [
    Math.round((upperThird / sumThirds) * 100),
    Math.round((midThird / sumThirds) * 100),
    Math.round((lowerThird / sumThirds) * 100),
  ];

  const maxW = Math.max(adjForeheadW, adjCheekW, adjJawW, 1);
  const widthProfile = {
    forehead: Math.round((adjForeheadW / maxW) * 100),
    cheekbones: Math.round((adjCheekW / maxW) * 100),
    jawline: Math.round((adjJawW / maxW) * 100),
    chin: Math.round((adjChinW / maxW) * 100),
  };

  // Multi-feature morphometric prototype scoring (calibrated on MediaPipe FaceMesh landmarks)
  const rawScores: Record<FaceShapeId, number> = {
    oval:
      0.30 * gaussianScore(lengthToWidthRatio, 1.43, 0.12) +
      0.22 * gaussianScore(foreheadToCheekRatio, 0.89, 0.08) +
      0.24 * gaussianScore(jawToCheekRatio, 0.80, 0.08) +
      0.14 * gaussianScore(jawAngleDeg, 134, 9) +
      0.10 * gaussianScore(chinTaperRatio, 0.56, 0.09),

    round:
      0.38 * gaussianScore(lengthToWidthRatio, 1.18, 0.11) +
      0.18 * gaussianScore(foreheadToCheekRatio, 0.87, 0.09) +
      0.20 * gaussianScore(jawToCheekRatio, 0.85, 0.08) +
      0.14 * gaussianScore(jawAngleDeg, 140, 8) +
      0.10 * gaussianScore(chinTaperRatio, 0.63, 0.09),

    square:
      0.26 * gaussianScore(lengthToWidthRatio, 1.24, 0.12) +
      0.20 * gaussianScore(foreheadToCheekRatio, 0.94, 0.07) +
      0.26 * gaussianScore(jawToCheekRatio, 0.93, 0.07) +
      0.18 * gaussianScore(jawAngleDeg, 123, 8) +
      0.10 * gaussianScore(chinTaperRatio, 0.67, 0.09),

    oblong:
      0.44 * gaussianScore(lengthToWidthRatio, 1.66, 0.14) +
      0.20 * gaussianScore(foreheadToCheekRatio, 0.92, 0.08) +
      0.20 * gaussianScore(jawToCheekRatio, 0.87, 0.08) +
      0.16 * gaussianScore(jawToForeheadRatio, 0.94, 0.09),

    heart:
      0.18 * gaussianScore(lengthToWidthRatio, 1.37, 0.15) +
      0.28 * gaussianScore(foreheadToCheekRatio, 0.97, 0.07) +
      0.24 * gaussianScore(jawToForeheadRatio, 0.77, 0.08) +
      0.16 * gaussianScore(jawToCheekRatio, 0.74, 0.08) +
      0.14 * gaussianScore(chinTaperRatio, 0.48, 0.08),

    diamond:
      0.20 * gaussianScore(lengthToWidthRatio, 1.44, 0.14) +
      0.30 * gaussianScore(foreheadToCheekRatio, 0.79, 0.07) +
      0.30 * gaussianScore(jawToCheekRatio, 0.75, 0.07) +
      0.20 * gaussianScore(chinTaperRatio, 0.50, 0.08),

    triangle:
      0.16 * gaussianScore(lengthToWidthRatio, 1.34, 0.15) +
      0.32 * gaussianScore(jawToForeheadRatio, 1.09, 0.09) +
      0.28 * gaussianScore(jawToCheekRatio, 0.98, 0.08) +
      0.24 * gaussianScore(foreheadToCheekRatio, 0.81, 0.08),
  };

  const scores: ShapeScore[] = (Object.entries(rawScores) as [FaceShapeId, number][])
    .map(([shape, val]) => ({
      shape,
      score: Math.round(Math.max(12, Math.min(98, val * 100))),
    }))
    .sort((a, b) => b.score - a.score);

  const primary = scores[0];
  const secondary = scores[1];
  const margin = primary.score - secondary.score;

  // Confidence reflects both absolute prototype fit and margin over runner-up
  const confidence = Math.round(Math.max(64, Math.min(96, primary.score * 0.75 + Math.min(20, margin) * 1.15)));

  // Canonical neoclassical micro-ratios (MediaPipe FaceMesh 468 landmarks)
  const ptSafe = (idx: number): NormalizedPoint => landmarks[idx] ?? kp.noseTip;
  const pEyeLOuter = toPixel(ptSafe(33), width, height);
  const pEyeLInner = toPixel(ptSafe(133), width, height);
  const pEyeRInner = toPixel(ptSafe(362), width, height);
  const pEyeROuter = toPixel(ptSafe(263), width, height);
  const pEyeLTop = toPixel(ptSafe(159), width, height);
  const pEyeLBot = toPixel(ptSafe(145), width, height);
  const pEyeRTop = toPixel(ptSafe(386), width, height);
  const pEyeRBot = toPixel(ptSafe(374), width, height);
  const pBrowLOuter = toPixel(ptSafe(70), width, height);
  const pBrowLPeak = toPixel(ptSafe(105), width, height);
  const pBrowLInner = toPixel(ptSafe(107), width, height);
  const pBrowROuter = toPixel(ptSafe(300), width, height);
  const pBrowRPeak = toPixel(ptSafe(334), width, height);
  const pBrowRInner = toPixel(ptSafe(336), width, height);
  const pAlarL = toPixel(ptSafe(129), width, height);
  const pAlarR = toPixel(ptSafe(358), width, height);
  const pUpperLipTop = toPixel(ptSafe(0), width, height);
  const pMouthL = toPixel(ptSafe(61), width, height);
  const pMouthR = toPixel(ptSafe(291), width, height);

  const eyeWidthL = Math.max(1, dist2D(pEyeLOuter, pEyeLInner));
  const eyeWidthR = Math.max(1, dist2D(pEyeRInner, pEyeROuter));
  const avgEyeWidth = (eyeWidthL + eyeWidthR) / 2;
  const interCanthalDist = Math.max(1, dist2D(pEyeLInner, pEyeRInner));
  const eyeSpacingValue = interCanthalDist / avgEyeWidth;
  const eyeSpacing: SpacingLevel =
    eyeSpacingValue < 0.90 ? "close" : eyeSpacingValue > 1.12 ? "wide" : "balanced";

  const avgEyeHeight = (dist2D(pEyeLTop, pEyeLBot) + dist2D(pEyeRTop, pEyeRBot)) / 2;
  const eyeSizeValue = ((avgEyeWidth / adjCheekW) * 0.6 + (avgEyeHeight / avgEyeWidth) * 0.4);
  const eyeSize: EyeSizeLevel =
    avgEyeWidth / adjCheekW < 0.195 || avgEyeHeight / avgEyeWidth < 0.25
      ? "small"
      : avgEyeWidth / adjCheekW > 0.235 || avgEyeHeight / avgEyeWidth > 0.36
        ? "large"
        : "balanced";

  const browLiftL =
    (Math.min(pBrowLOuter.y, pBrowLInner.y) - pBrowLPeak.y) / Math.max(1, eyeWidthL);
  const browLiftR =
    (Math.min(pBrowROuter.y, pBrowRInner.y) - pBrowRPeak.y) / Math.max(1, eyeWidthR);
  const avgBrowLift = (browLiftL + browLiftR) / 2;
  const browArch: BrowArchType =
    avgBrowLift < 0.08 ? "flat" : avgBrowLift > 0.22 ? "high_arch" : "soft_arch";

  const interBrowRatioVal = dist2D(pBrowLInner, pBrowRInner) / avgEyeWidth;
  const interBrowSpacing: SpacingLevel =
    interBrowRatioVal < 0.85 ? "close" : interBrowRatioVal > 1.2 ? "wide" : "balanced";

  const noseWidth = Math.max(1, dist2D(pAlarL, pAlarR));
  const noseToEyeVal = noseWidth / interCanthalDist;
  const noseToEyeSpacing: NoseToEyeLevel =
    noseToEyeVal < 0.88 ? "narrow" : noseToEyeVal > 1.14 ? "wide" : "balanced";

  const noseLenVal = midThird / Math.max(1, faceLength);
  const noseLengthRatio: ThirdLevel =
    noseLenVal < 0.29 ? "short" : noseLenVal > 0.36 ? "long" : "balanced";

  const philtrumVal = dist2D(pSubnasale, pUpperLipTop) / Math.max(1, lowerThird);
  const philtrumRatio: ThirdLevel =
    philtrumVal < 0.27 ? "short" : philtrumVal > 0.38 ? "long" : "balanced";

  const mouthWidth = dist2D(pMouthL, pMouthR);
  const mouthToNoseVal = mouthWidth / noseWidth;
  const mouthToNoseRatio: NoseToEyeLevel =
    mouthToNoseVal < 1.32 ? "narrow" : mouthToNoseVal > 1.68 ? "wide" : "balanced";

  const faceScale: FaceScaleLevel =
    lengthToWidthRatio < 1.22 && cheekWidth / width < 0.26
      ? "petite"
      : lengthToWidthRatio > 1.52 || adjJawW / adjCheekW > 0.92
        ? "broad"
        : "medium";

  const midfaceLevel: ThirdLevel =
    facialThirds[1] < 29 ? "short" : facialThirds[1] > 35 ? "long" : "balanced";
  const lowerThirdLevel: ThirdLevel =
    facialThirds[2] < 31 ? "short" : facialThirds[2] > 37 ? "long" : "balanced";

  const balanceGoals: BalanceGoal[] = [];
  if (facialThirds[0] > 36) balanceGoals.push("shorten_upper_third");
  if (facialThirds[0] < 30) balanceGoals.push("lengthen_upper_third");
  if (lowerThirdLevel === "short") balanceGoals.push("lengthen_lower_third");
  if (lowerThirdLevel === "long") balanceGoals.push("shorten_lower_third");
  if (midfaceLevel === "long") balanceGoals.push("break_long_midface");
  if (lengthToWidthRatio > 1.52) balanceGoals.push("add_side_width");
  if (jawAngleDeg < 126 && primary.shape === "square") balanceGoals.push("soften_jaw_angles");
  if (primary.shape === "round") balanceGoals.push("define_jaw_angles");

  const microRatios: MicroFacialRatios = {
    eyeSpacing,
    eyeSpacingValue: Number(eyeSpacingValue.toFixed(2)),
    eyeSize,
    eyeSizeValue: Number(eyeSizeValue.toFixed(2)),
    browArch,
    interBrowSpacing,
    noseToEyeSpacing,
    noseLengthRatio,
    philtrumRatio,
    mouthToNoseRatio,
    faceScale,
    midfaceLevel,
    lowerThirdLevel,
    balanceGoals: Array.from(new Set(balanceGoals)).slice(0, 3),
  };

  const metrics: FacialMetrics = {
    lengthToWidthRatio,
    foreheadToCheekRatio,
    jawToCheekRatio,
    jawToForeheadRatio,
    chinTaperRatio,
    jawAngleDeg,
    facialThirds,
    widthProfile,
    microRatios,
    samplesAveraged,
    pose,
  };

  return {
    primaryShape: primary.shape,
    secondaryShape: margin <= 10 ? secondary.shape : null,
    confidence,
    scores,
    metrics,
    keypoints: kp,
  };
}

/**
 * Samples brightness in the central face region of a video or image element.
 * Returns a lighting quality score from 0 to 100.
 */
export function estimateLightingScore(
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
  sampleCanvas: HTMLCanvasElement
): number {
  const ctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return 80;
  const sw = 32;
  const sh = 32;
  sampleCanvas.width = sw;
  sampleCanvas.height = sh;

  try {
    ctx.drawImage(source, 0, 0, sw, sh);
    const data = ctx.getImageData(8, 6, 16, 20).data;
    let totalLum = 0;
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      totalLum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      count++;
    }
    const avg = count > 0 ? totalLum / count : 128;
    // Ideal average face luminance sits between 85 and 195
    if (avg < 45) return Math.round((avg / 45) * 40);
    if (avg > 235) return 55;
    if (avg >= 80 && avg <= 200) return 92;
    return 72;
  } catch {
    return 80;
  }
}
