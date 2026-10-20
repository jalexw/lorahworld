// effect-timeline.ts
//
// The curves every transient effect plays along: how far through its life
// it is, easing, a rise-and-fall envelope and looping phases — pure
// numbers in, numbers out, so each visual's frame callback is a few calls.

/** How far an effect started at `started_at_ms` is through `duration_ms`, 0..1. */
export function effectProgress(
  started_at_ms: number,
  now_ms: number,
  duration_ms: number,
): number {
  if (duration_ms <= 0) return 1;
  return Math.min(1, Math.max(0, (now_ms - started_at_ms) / duration_ms));
}

/** Fast at first, settling at the end. */
export function easeOutCubic(x: number): number {
  const clamped: number = Math.min(1, Math.max(0, x));
  return 1 - Math.pow(1 - clamped, 3);
}

/**
 * 0 → 1 → 0 over an effect's life: rising over the first `fade_in` of it
 * and falling over the last `fade_out` (fractions of the whole), full in
 * between.
 */
export function fadeEnvelope(progress: number, fade_in: number, fade_out: number): number {
  const p: number = Math.min(1, Math.max(0, progress));
  const rising: number = fade_in > 0 ? Math.min(1, p / fade_in) : 1;
  const falling: number = fade_out > 0 ? Math.min(1, (1 - p) / fade_out) : p < 1 ? 1 : 0;
  return Math.max(0, Math.min(rising, falling));
}

/** Where a loop of `period_seconds` is at `t_seconds` (offset by a fraction), in [0, 1). */
export function loopPhase(t_seconds: number, period_seconds: number, offset: number = 0): number {
  if (period_seconds <= 0) return 0;
  const phase: number = t_seconds / period_seconds + offset;
  return phase - Math.floor(phase);
}

/** A loop's own rise and fall: 0 at either end of the loop, 1 at its middle. */
export function loopSwell(phase: number): number {
  return Math.sin(Math.min(1, Math.max(0, phase)) * Math.PI);
}
