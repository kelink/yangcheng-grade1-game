import type { ArcadeResult } from '../games/types.ts';
import type { ArcadeStats, SaveDataV7 } from '../types/index.ts';

export const STORAGE_KEY = 'yangcheng_grade1_save_v7';
const LEGACY_KEYS = [
  'yangcheng_grade1_save_v6',
  'yangcheng_grade1_save_v5',
  'yangcheng_grade1_save_v4',
  'yangcheng_grade1_save_v3',
  'yangcheng_grade1_save_v2',
  'yangcheng_grade1_save_v1',
];

export interface PersistedSnapshot {
  progress?: Partial<SaveDataV7>;
  seed?: number;
  activeRun?: {
    deck: unknown[];
    index: number;
    [key: string]: unknown;
  } | null;
  saveVersion?: number;
  [key: string]: unknown;
}

export function loadSave(): PersistedSnapshot | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      LEGACY_KEYS.map((k) => window.localStorage.getItem(k)).find(Boolean) ||
      null;
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedSnapshot;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function writeSave(snap: PersistedSnapshot): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const payload = { ...snap, saveVersion: 7 };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota/private mode errors
  }
}

const TIER_ORDER: Record<string, number> = { B: 1, A: 2, S: 3, SS: 4, SSS: 5 };

export function recordArcadeResult(progress: SaveDataV7, result: ArcadeResult): ArcadeStats {
  if (!progress.arcadeStats || typeof progress.arcadeStats !== 'object') {
    progress.arcadeStats = {};
  }
  const prev: ArcadeStats = progress.arcadeStats[result.gameId] || {
    runs: 0,
    bestScore: 0,
    bestCombo: 0,
    bestTier: 'B',
    totalCoins: 0,
  };
  const next: ArcadeStats = {
    runs: prev.runs + 1,
    bestScore: Math.max(prev.bestScore, result.score),
    bestCombo: Math.max(prev.bestCombo, result.maxCombo),
    bestTier:
      (TIER_ORDER[result.tier] || 0) >= (TIER_ORDER[prev.bestTier] || 0)
        ? result.tier
        : prev.bestTier,
    totalCoins: prev.totalCoins + result.coinsEarned,
  };
  progress.arcadeStats[result.gameId] = next;

  progress.coins = (progress.coins || 0) + result.coinsEarned;
  progress.totalStars = (progress.totalStars || 0) + result.starsEarned;
  progress.totalAnswered = (progress.totalAnswered || 0) + result.total;
  progress.totalCorrect = (progress.totalCorrect || 0) + result.correct;
  progress.bestStreak = Math.max(progress.bestStreak || 0, result.maxCombo);

  const hist = Array.isArray(progress.history) ? progress.history : [];
  hist.unshift({
    at: new Date().toISOString(),
    mode: 'arcade',
    arcadeGame: result.gameId,
    subject: result.subject === 'mix' ? 'all' : result.subject,
    unitId: result.unitId,
    correct: result.correct,
    total: result.total,
    accuracy: result.accuracy,
    stars: result.starsEarned,
    coins: result.coinsEarned,
    tier: result.tier,
  });
  progress.history = hist.slice(0, 10);
  return next;
}
