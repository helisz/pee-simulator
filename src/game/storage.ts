import type { LevelRecord } from '../types/game';

const STORAGE_KEY = 'golden_arc_records_v3';
const MAX_RECORDS = 30;

export function loadRecords(): LevelRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as LevelRecord[];
  } catch {
    return [];
  }
}

export function saveRecord(record: LevelRecord): LevelRecord[] {
  const existing = loadRecords();
  const next = [record, ...existing]
    .sort((a, b) => b.highScore - a.highScore)
    .slice(0, MAX_RECORDS);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function getBestScore(): number {
  const records = loadRecords();
  if (records.length === 0) return 0;
  return records[0].highScore;
}

export function clearRecords(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
