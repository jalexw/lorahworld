// thunder-schedule.ts
//
// Which thunder to roll, and when: the same deterministic strikes the sky
// flashes for (`world/atmosphere/lightning.ts`: the world's seed and its
// clock decide every bolt, so every client hears the same storm), each
// heard `getThunderDelayMs` after its flash — near strikes all but at once,
// far ones a couple of seconds later. Once per lightning slot the tracker
// looks ahead to the end of the slot the clock is in, so a strike's thunder
// can be scheduled on the audio clock to the millisecond before it is due
// (and the per-frame cost is nil). A world swap or a jump of the clock
// starts afresh rather than replaying the storm. Pure.

import {
  getLightningStrikesBetween,
  getThunderDelayMs,
  LIGHTNING_MAX_DISTANCE,
  LIGHTNING_MIN_DISTANCE,
  LIGHTNING_SLOT_MS,
  type ILightningStrike,
} from "@/game/world/atmosphere/lightning";

/** A jump of the world's clock larger than this (or any step back) starts the tracker afresh. */
export const THUNDER_MAX_CLOCK_STEP_MS = 10_000 as const satisfies number;

/** Thunder due longer ago than this (a hitch, a hidden tab) is dropped rather than played late. */
export const THUNDER_MAX_LATENESS_SECONDS = 0.35 as const satisfies number;

export interface IThunderTracker {
  /** The world the tracker follows. */
  world: string | null;
  /** Strikes up to here (world clock, ms) have been handed out; null before the first frame. */
  until_ms: number | null;
}

export function createThunderTracker(): IThunderTracker {
  return { world: null, until_ms: null };
}

const NO_STRIKES: readonly ILightningStrike[] = Object.freeze([]);

/**
 * The strikes whose thunder has not been handed out yet, up to the end of
 * the current lightning slot (some still to come). Returns a shared empty
 * list on most frames: only a frame entering a new slot looks again.
 */
export function collectThunderStrikes(
  tracker: IThunderTracker,
  world: string | null,
  now_ms: number,
  strikes_per_minute: number,
  seed: number,
): readonly ILightningStrike[] {
  if (
    world !== tracker.world ||
    tracker.until_ms === null ||
    !Number.isFinite(now_ms) ||
    now_ms < tracker.until_ms - LIGHTNING_SLOT_MS ||
    now_ms - tracker.until_ms > THUNDER_MAX_CLOCK_STEP_MS
  ) {
    tracker.world = world;
    tracker.until_ms = Number.isFinite(now_ms) ? now_ms : null;
    return NO_STRIKES;
  }
  const horizon: number = (Math.floor(now_ms / LIGHTNING_SLOT_MS) + 1) * LIGHTNING_SLOT_MS;
  if (horizon <= tracker.until_ms) {
    return NO_STRIKES;
  }
  const from: number = tracker.until_ms;
  tracker.until_ms = horizon;
  if (!(strikes_per_minute > 0)) {
    return NO_STRIKES;
  }
  return getLightningStrikesBetween(from, horizon, strikes_per_minute, seed);
}

/** How near a strike fell, in [0, 1]: 1 at the nearest a bolt lands, 0 at the farthest. */
export function thunderNearness(strike: ILightningStrike): number {
  const t: number = (strike.distance - LIGHTNING_MIN_DISTANCE) / (LIGHTNING_MAX_DISTANCE - LIGHTNING_MIN_DISTANCE);
  return Math.min(1, Math.max(0, 1 - t));
}

/** Seconds from the clock's `now_ms` until a strike's thunder reaches the listener (negative: overdue). */
export function thunderArrivesIn(strike: ILightningStrike, now_ms: number): number {
  return (strike.at_ms + getThunderDelayMs(strike) - now_ms) / 1000;
}

/**
 * Where round the listener a strike fell, as a stereo position in [-1, 1],
 * given the listener's right-hand direction on the ground plane. The strike
 * lies along its heading (x = cos, z = sin, as the wind's).
 */
export function thunderPan(strike: ILightningStrike, right_x: number, right_z: number): number {
  const pan: number = Math.cos(strike.heading) * right_x + Math.sin(strike.heading) * right_z;
  return Number.isFinite(pan) ? Math.min(1, Math.max(-1, pan)) : 0;
}
