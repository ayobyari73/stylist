import { SavedScanRecord } from "../types/face";

const STORAGE_KEY = "rokhsanj_scan_history_v1";
const MAX_RECORDS = 12;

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
