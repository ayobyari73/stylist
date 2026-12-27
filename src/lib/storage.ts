import { FaceShapeId, SavedScanRecord, StylePreference } from "../types/face";

const STORAGE_KEY = "rokhsanj_scan_history_v1";
const PREF_KEY = "rokhsanj_style_preference_v1";
const MANUAL_SHAPE_KEY = "rokhsanj_manual_shape_v1";
const MAX_RECORDS = 12;

export function loadStylePreference(): StylePreference {
  try {
    const val = localStorage.getItem(PREF_KEY);
    if (val === "male" || val === "female" || val === "neutral") return val;
    return "male";
  } catch {
    return "male";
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
