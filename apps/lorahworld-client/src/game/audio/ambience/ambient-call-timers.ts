// ambient-call-timers.ts
//
// When the ambience's occasional calls are heard: each kind (birdsong,
// crickets, a campfire's crackles, a cave's drips) keeps a countdown to its
// next call, drawn at random around a mean interval that shortens as the
// mixer's density for it rises (`ambience-mix.ts`) — so a dawn meadow is
// busy with birds and a cloudy afternoon has the odd one. Random gaps (an
// exponential draw, floored) rather than a beat keep it from ticking like a
// clock. Pure: the randomness is injected.

export type AmbientCallKind = "birds" | "crickets" | "crackles" | "drips";

export const AMBIENT_CALL_KINDS = [
  "birds",
  "crickets",
  "crackles",
  "drips",
] as const satisfies readonly AmbientCallKind[];

/** Seconds between calls at full density, on average. */
export const AMBIENT_CALL_MEAN_SECONDS: Readonly<Record<AmbientCallKind, number>> = {
  birds: 2.2,
  crickets: 0.35,
  crackles: 0.2,
  drips: 2.4,
};

/** The shortest gap between two calls of a kind, in seconds. */
export const AMBIENT_CALL_MIN_SECONDS: Readonly<Record<AmbientCallKind, number>> = {
  birds: 0.45,
  crickets: 0.07,
  crackles: 0.03,
  drips: 0.6,
};

/** Below this density a kind is silent and its countdown holds. */
export const AMBIENT_CALL_MIN_DENSITY = 0.02 as const satisfies number;

/** The longest frame a countdown runs through at once (a hidden tab does not fire a burst). */
export const AMBIENT_CALL_MAX_STEP_SECONDS = 0.25 as const satisfies number;

export type TAmbientCallTimers = Record<AmbientCallKind, number>;

/** Fresh countdowns, a little apart so nothing calls the moment the bed starts. */
export function createAmbientCallTimers(): TAmbientCallTimers {
  return { birds: 1.5, crickets: 0.8, crackles: 0.3, drips: 1.2 };
}

/** The gap before the next call of a kind at a density in (0, 1]. */
export function nextAmbientCallSeconds(
  kind: AmbientCallKind,
  density: number,
  random: () => number,
): number {
  const mean: number = AMBIENT_CALL_MEAN_SECONDS[kind] / Math.max(density, AMBIENT_CALL_MIN_DENSITY);
  const draw: number = -Math.log(1 - Math.min(0.999, Math.max(0, random())));
  return Math.max(AMBIENT_CALL_MIN_SECONDS[kind], draw * mean);
}

/**
 * Run a kind's countdown on by `delta` seconds at a density; true when a
 * call is due this frame (the countdown is re-armed for the next).
 */
export function advanceAmbientCallTimer(
  timers: TAmbientCallTimers,
  kind: AmbientCallKind,
  density: number,
  delta: number,
  random: () => number,
): boolean {
  if (!(density >= AMBIENT_CALL_MIN_DENSITY)) {
    return false;
  }
  timers[kind] -= Math.min(Math.max(0, delta), AMBIENT_CALL_MAX_STEP_SECONDS);
  if (timers[kind] > 0) {
    return false;
  }
  timers[kind] = nextAmbientCallSeconds(kind, density, random);
  return true;
}
