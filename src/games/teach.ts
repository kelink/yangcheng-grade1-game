import type { ArcadeQuestion } from './types.ts';

/** A correct hit keeps the arcade tempo; only the teaching beat needs room to read. */
export const CORRECT_HOLD_MS = 620;

/**
 * How long a wrong answer keeps its "which card was right" screen before the next
 * question spawns. The same answer is also read out by the speech queue, so the old
 * sub-second pause was replaced by the next prompt while the child was still listening.
 * shortcut: length heuristic, not real speech duration; upgrade by awaiting the
 * utterance end if the arcade manager ever exposes it to the games.
 */
export function teachHoldMs(question: Pick<ArcadeQuestion, 'answer'>): number {
  const chars = [...question.answer].length;
  return Math.min(2400, Math.max(1400, 1000 + chars * 200));
}

/** Answer text tied back to the numbered card the child was shown. */
export function teachLabel(question: Pick<ArcadeQuestion, 'answer' | 'correctIndex'>): string {
  return `0${question.correctIndex + 1} · ${question.answer}`;
}
