import { FaceShapeId, SavedScanRecord, StylePreference, UserProfile } from "../types/face";

const STORAGE_KEY = "rokhsanj_scan_history_v1";
const PREF_KEY = "rokhsanj_style_preference_v1";
const MANUAL_SHAPE_KEY = "rokhsanj_manual_shape_v1";
const PROFILE_KEY = "rokhsanj_user_profile_v1";
const MAX_RECORDS = 12;

export function normalizeDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

export function normalizePhoneNumber(input: string): string {
  const cleaned = normalizeDigits(input).replace(/[\s\-().]/g, "");
  if (cleaned.startsWith("+98")) return `0${cleaned.slice(3)}`;
  if (cleaned.startsWith("0098")) return `0${cleaned.slice(4)}`;
  if (cleaned.startsWith("98") && cleaned.length === 12) return `0${cleaned.slice(2)}`;
  if (cleaned.startsWith("9") && cleaned.length === 10) return `0${cleaned}`;
  return cleaned;
}

export function isValidPhoneNumber(input: string): boolean {
  const norm = normalizePhoneNumber(input);
  // Iranian mobile (09XXXXXXXXX) or clean international numeric phone (8-15 digits, optional leading +)
  return /^09\d{9}$/.test(norm) || /^\+?\d{8,15}$/.test(norm);
}

export function loadUserProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    if (
      typeof parsed?.name === "string" &&
      parsed.name.trim().length > 0 &&
      typeof parsed?.age === "number" &&
      parsed.age >= 2 &&
      parsed.age <= 110 &&
      (parsed.gender === "male" || parsed.gender === "female")
    ) {
      return {
        name: parsed.name.trim(),
        age: Math.round(parsed.age),
        gender: parsed.gender,
        ...(typeof parsed.phone === "string" && parsed.phone.trim()
          ? { phone: parsed.phone.trim() }
          : {}),
        ...(parsed.hairTexture ? { hairTexture: parsed.hairTexture } : {}),
        ...(parsed.hairDensity ? { hairDensity: parsed.hairDensity } : {}),
        ...(parsed.foreheadHeight ? { foreheadHeight: parsed.foreheadHeight } : {}),
        ...(parsed.templeRecession ? { templeRecession: parsed.templeRecession } : {}),
        ...(parsed.cowlickFront ? { cowlickFront: parsed.cowlickFront } : {}),
        ...(parsed.beardPattern ? { beardPattern: parsed.beardPattern } : {}),
        ...(parsed.browWidth ? { browWidth: parsed.browWidth } : {}),
        ...(typeof parsed.currentGlassesCode === "string" && parsed.currentGlassesCode.trim()
          ? { currentGlassesCode: parsed.currentGlassesCode.trim() }
          : {}),
        ...(parsed.wearsRxGlasses ? { wearsRxGlasses: parsed.wearsRxGlasses } : {}),
        ...(parsed.noseBridge ? { noseBridge: parsed.noseBridge } : {}),
        ...(parsed.chinProjection ? { chinProjection: parsed.chinProjection } : {}),
        ...(parsed.neckLength ? { neckLength: parsed.neckLength } : {}),
        ...(parsed.hijabStyle ? { hijabStyle: parsed.hijabStyle } : {}),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveUserProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage failures cleanly
  }
}

export function clearUserProfile(): void {
  try {
    localStorage.removeItem(PROFILE_KEY);
  } catch {
    // Ignore
  }
}

export function loadStylePreference(): StylePreference {
  try {
    const val = localStorage.getItem(PREF_KEY);
    if (val === "male" || val === "female" || val === "neutral") return val;
    return "neutral";
  } catch {
    return "neutral";
  }
}

export function saveStylePreference(pref: StylePreference): void {
  try {
    localStorage.setItem(PREF_KEY, pref);
  } catch {
    // Ignore storage failures cleanly
  }
}

const VALID_SHAPES: readonly FaceShapeId[] = [
  "oval",
  "round",
  "square",
  "oblong",
  "heart",
  "diamond",
  "triangle",
];

export function loadManualShape(): FaceShapeId | null {
  try {
    const val = localStorage.getItem(MANUAL_SHAPE_KEY);
    if (val && (VALID_SHAPES as readonly string[]).includes(val)) {
      return val as FaceShapeId;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveManualShape(shape: FaceShapeId): void {
  try {
    localStorage.setItem(MANUAL_SHAPE_KEY, shape);
  } catch {
    // Ignore storage failures cleanly
  }
}

export function clearManualShape(): void {
  try {
    localStorage.removeItem(MANUAL_SHAPE_KEY);
  } catch {
    // Ignore
  }
}

export function loadScanHistory(): SavedScanRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveScanRecord(record: SavedScanRecord): SavedScanRecord[] {
  const existing = loadScanHistory();
  const next = [record, ...existing.filter((item) => item.id !== record.id)].slice(0, MAX_RECORDS);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // If quota exceeded due to thumbnails, trim older entries
    const trimmed = next.slice(0, 5);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore storage failure cleanly
    }
  }
  return next;
}

export function deleteScanRecord(id: string): SavedScanRecord[] {
  const existing = loadScanHistory();
  const next = existing.filter((item) => item.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage failure
  }
  return next;
}

export function clearScanHistory(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
