// world-clock-smoothing.ts
//
// The world's clock between timeSyncs. The server stamps `world_time` on
// every tick (40 a second); effects that move with the clock — a shooting
// star sliding across the sky, a lightning flash's flicker — would step at
// that rate if they read it raw. This carries the latest sync forward by the
// frame time since it arrived (a little, never past a cap), and keeps the
// result from stepping backward when the next sync lands a hair behind the
// extrapolation; a big jump (an admin's `/time`, a world swap) resets it.
// Pure, so it is unit-testable.

/** Furthest the clock is carried past its latest sync, in ms. */
export const MAX_CLOCK_EXTRAPOLATION_MS = 250 as const satisfies number;
/** A sync this far from the smoothed clock (either way) is a jump, not drift. */
export const CLOCK_JUMP_MS = 2000 as const satisfies number;

export interface IWorldClockTracker {
  /** The latest synced world time seen, or null before the first. */
  synced_ms: number | null;
  /** The render clock (seconds) when that sync was first seen. */
  seen_at_s: number;
  /** The smoothed clock last returned. */
  smoothed_ms: number;
}

export function createWorldClockTracker(): IWorldClockTracker {
  return { synced_ms: null, seen_at_s: 0, smoothed_ms: 0 };
}

/**
 * The smoothed world clock for this frame, given the latest synced world
 * time and the render clock (seconds). Advances `tracker`.
 */
export function smoothWorldClock(
  tracker: IWorldClockTracker,
  synced_ms: number,
  now_s: number,
): number {
  if (tracker.synced_ms === null || synced_ms !== tracker.synced_ms) {
    tracker.synced_ms = synced_ms;
    tracker.seen_at_s = now_s;
  }
  const carried: number = Math.min(
    MAX_CLOCK_EXTRAPOLATION_MS,
    Math.max(0, (now_s - tracker.seen_at_s) * 1000),
  );
  const estimate: number = synced_ms + carried;
  const jumped: boolean = Math.abs(estimate - tracker.smoothed_ms) > CLOCK_JUMP_MS;
  tracker.smoothed_ms = jumped ? estimate : Math.max(tracker.smoothed_ms, estimate);
  return tracker.smoothed_ms;
}
