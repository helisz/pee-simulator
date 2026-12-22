import type { LevelRecord, StyleRank } from '../types/game';

const STORAGE_KEY = 'golden_arc_records_v3';
const WALLET_KEY = 'golden_arc_wallet_points_v1';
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

/** Persistent Golden Points (黄金积分) for future shop purchases */
export function loadWalletPoints(): number {
  try {
    const raw = localStorage.getItem(WALLET_KEY);
    const num = Number(raw);
    return Number.isFinite(num) && num >= 0 ? Math.floor(num) : 0;
  } catch {
    return 0;
  }
}

export function addWalletPoints(delta: number): number {
  const next = Math.max(0, loadWalletPoints() + Math.floor(delta));
  try {
    localStorage.setItem(WALLET_KEY, String(next));
  } catch {
    // ignore
  }
  return next;
}

export function spendWalletPoints(cost: number): { ok: boolean; balance: number } {
  const current = loadWalletPoints();
  if (cost <= 0 || current < cost) {
    return { ok: false, balance: current };
  }
  const next = current - Math.floor(cost);
  try {
    localStorage.setItem(WALLET_KEY, String(next));
  } catch {
    // ignore
  }
  return { ok: true, balance: next };
}

/**
 * Compute Golden Points earned for a round:
 * Baseline A = 100 pts (1.0x), lower below A, higher above A, SSS max (2.5x), F = 10 consolation.
 * Cleared higher levels also get +10% per level above L1 (up to +100%).
 */
export function computeGoldenPoints(rank: StyleRank, levelId: number): number {
  if (rank === 'F') return 10;
  const baseByRank: Record<StyleRank, number> = {
    NONE: 0,
    F: 10,
    C: 35,
    B: 60,
    A: 100,
    S: 135,
    SS: 180,
    SSS: 250,
  };
  const base = baseByRank[rank] ?? 0;
  if (base <= 0) return 0;
  const levelMult = 1 + Math.min(1.0, Math.max(0, levelId - 1) * 0.1);
  return Math.round(base * levelMult);
}
