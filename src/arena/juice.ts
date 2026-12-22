export type JuiceTier = 'small' | 'medium' | 'large';

export interface JuiceOptions {
  reduceMotion?: boolean;
  shakeStrength?: number; // 0..1
  reduceFlash?: boolean;
}

export interface ShakeOffset {
  x: number;
  y: number;
  rot: number;
}

/**
 * Shared minimal game-feel helper:
 * - Trauma-based decaying shake using summed sines on real elapsed time (never random per-frame jitter)
 * - Single-owner wall-clock Hit-Stop deadline so overlapping hits never freeze or stack time
 * - WCAG 2.3.1 flash throttle (< 3 flashes/sec)
 */
export function createJuice(initialOpts?: JuiceOptions) {
  let opts: Required<JuiceOptions> = {
    reduceMotion: Boolean(initialOpts?.reduceMotion),
    shakeStrength:
      typeof initialOpts?.shakeStrength === 'number'
        ? Math.max(0, Math.min(1, initialOpts.shakeStrength))
        : 1,
    reduceFlash: Boolean(initialOpts?.reduceFlash),
  };

  let trauma = 0;
  let elapsedReal = 0;
  let hitStopUntil = 0;
  let lastFlashAt = -9999;

  // Deterministic non-harmonic frequencies for smooth organic summed-sine shake
  const freqs = { x1: 29.7, x2: 47.3, y1: 31.1, y2: 53.9, r1: 23.5 };

  const tierParams: Record<JuiceTier, { trauma: number; stopMs: number }> = {
    small: { trauma: 0.24, stopMs: 0 },
    medium: { trauma: 0.45, stopMs: 48 },
    large: { trauma: 0.72, stopMs: 110 },
  };

  function setOptions(next: JuiceOptions) {
    opts = {
      reduceMotion:
        typeof next.reduceMotion === 'boolean' ? next.reduceMotion : opts.reduceMotion,
      shakeStrength:
        typeof next.shakeStrength === 'number'
          ? Math.max(0, Math.min(1, next.shakeStrength))
          : opts.shakeStrength,
      reduceFlash:
        typeof next.reduceFlash === 'boolean' ? next.reduceFlash : opts.reduceFlash,
    };
  }

  function addTrauma(amount: number) {
    if (opts.reduceMotion || opts.shakeStrength <= 0) return;
    trauma = Math.min(1, trauma + amount);
  }

  function trigger(tier: JuiceTier, nowMs = performance.now()): {
    allowFlash: boolean;
    hitStopMs: number;
  } {
    const p = tierParams[tier];
    addTrauma(p.trauma);

    let hitStopMs = 0;
    if (p.stopMs > 0 && !opts.reduceMotion) {
      const targetUntil = nowMs + p.stopMs;
      if (targetUntil > hitStopUntil) {
        hitStopUntil = targetUntil;
        hitStopMs = p.stopMs;
      }
    }

    // Cap flashes strictly under 3 flashes/sec (>= 420ms apart) per WCAG 2.3.1
    const allowFlash = !opts.reduceFlash && nowMs - lastFlashAt >= 420;
    if (allowFlash) lastFlashAt = nowMs;

    return { allowFlash, hitStopMs };
  }

  function isFrozen(nowMs = performance.now()): boolean {
    return nowMs < hitStopUntil;
  }

  function step(dtReal: number, maxOffsetPx = 10, maxRotRad = 0.018): ShakeOffset {
    elapsedReal += Math.min(0.05, Math.max(0, dtReal));
    trauma = Math.max(0, trauma - dtReal * 2.2);

    if (opts.reduceMotion || opts.shakeStrength <= 0 || trauma <= 0.001) {
      return { x: 0, y: 0, rot: 0 };
    }

    const amp = trauma * trauma * opts.shakeStrength;
    const t = elapsedReal;
    return {
      x: (Math.sin(t * freqs.x1) * 0.65 + Math.sin(t * freqs.x2) * 0.35) * maxOffsetPx * amp,
      y: (Math.sin(t * freqs.y1) * 0.65 + Math.cos(t * freqs.y2) * 0.35) * maxOffsetPx * amp,
      rot: Math.sin(t * freqs.r1) * maxRotRad * amp,
    };
  }

  function reset() {
    trauma = 0;
    hitStopUntil = 0;
    lastFlashAt = -9999;
  }

  return {
    setOptions,
    addTrauma,
    trigger,
    isFrozen,
    step,
    reset,
    getTrauma: () => trauma,
    getOptions: () => ({ ...opts }),
  };
}

export type JuiceController = ReturnType<typeof createJuice>;
