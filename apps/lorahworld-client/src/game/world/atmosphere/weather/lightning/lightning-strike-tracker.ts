// lightning-strike-tracker.ts
//
// Which lightning strikes a renderer has to start this frame, read off the
// shared schedule (`../../lightning.ts`) between the world-clock time it
// looked last and now — so every client draws the same strikes at the same
// moments. A jump in the clock (an admin's `/time`, a world swap, a long
// hidden tab) starts afresh rather than replaying what was missed. Also
// which strike is flashing right now, for the clouds lit from below. Pure.

import {
  getLightningStrikeInSlot,
  getLightningStrikesBetween,
  LIGHTNING_FLASH_MS,
  LIGHTNING_SLOT_MS,
  type ILightningStrike,
} from "../../lightning";

/** Longest gap between frames worth catching up on, in world-clock ms. */
export const MAX_LIGHTNING_CATCH_UP_MS = 2000 as const satisfies number;

export interface ILightningStrikeTracker {
  /** The world-clock time last looked at, or null before the first look. */
  last_ms: number | null;
}

export function createLightningStrikeTracker(): ILightningStrikeTracker {
  return { last_ms: null };
}

const NO_STRIKES: readonly ILightningStrike[] = Object.freeze([]);

/** The strikes that fell since the tracker last looked (none on the first look or after a jump). */
export function takeNewLightningStrikes(
  tracker: ILightningStrikeTracker,
  world_time_ms: number,
  strikes_per_minute: number,
  seed: number,
): readonly ILightningStrike[] {
  const last: number | null = tracker.last_ms;
  tracker.last_ms = world_time_ms;
  if (
    last === null ||
    !(strikes_per_minute > 0) ||
    world_time_ms <= last ||
    world_time_ms - last > MAX_LIGHTNING_CATCH_UP_MS
  ) {
    return NO_STRIKES;
  }
  return getLightningStrikesBetween(last, world_time_ms, strikes_per_minute, seed);
}

/** The latest strike still flashing at a moment on the world's clock, or null. */
export function getFlashingLightningStrike(
  world_time_ms: number,
  strikes_per_minute: number,
  seed: number,
): ILightningStrike | null {
  if (!(strikes_per_minute > 0)) {
    return null;
  }
  const slot: number = Math.floor(world_time_ms / LIGHTNING_SLOT_MS);
  for (const candidate of [slot, slot - 1]) {
    const strike = getLightningStrikeInSlot(candidate, strikes_per_minute, seed);
    if (strike && strike.at_ms <= world_time_ms && world_time_ms - strike.at_ms < LIGHTNING_FLASH_MS) {
      return strike;
    }
  }
  return null;
}
