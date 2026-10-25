// lightning.ts
//
// When lightning strikes in a storm, read off the world's clock: time is cut
// into one-second slots and each slot's dice (the world's seed and the
// slot's index) decide whether a bolt falls in it, when within it, where
// round the viewer, how far away and how bright. Every client in a world
// rolls the same strikes, so players see the flash together, and anything
// that wants a strike — the flash on the lights, the bolt in the sky, the
// thunder rolling after it — asks the same schedule. Pure.

import { atmosphereHash, seededStream } from "./atmosphere-hash";

/** Length of one lightning slot, in milliseconds. */
export const LIGHTNING_SLOT_MS = 1000 as const satisfies number;

/** How long a strike's flash lasts, in milliseconds. */
export const LIGHTNING_FLASH_MS = 450 as const satisfies number;

/** Nearest and farthest a strike lands from the viewer, in world units. */
export const LIGHTNING_MIN_DISTANCE = 25 as const satisfies number;
export const LIGHTNING_MAX_DISTANCE = 220 as const satisfies number;

/**
 * How fast thunder travels, in world units per second — slower than sound
 * really is, so a distant strike's thunder lags noticeably behind its flash.
 */
export const THUNDER_SPEED = 110 as const satisfies number;

export interface ILightningStrike {
  /** The slot's index (stable id for the strike). */
  slot: number;
  /** When it strikes, on the world's clock (ms). */
  at_ms: number;
  /** Where round the viewer, as a heading on the ground plane (radians). */
  heading: number;
  /** How far from the viewer it lands, in world units. */
  distance: number;
  /** How bright, in (0, 1]. Nearer strikes are brighter. */
  brightness: number;
  /** A seed for the bolt's jagged shape. */
  shape_seed: number;
}

/** The strike falling in a slot at a strike rate (per minute), or null for none. */
export function getLightningStrikeInSlot(
  slot: number,
  strikes_per_minute: number,
  seed: number = 0,
): ILightningStrike | null {
  if (!(strikes_per_minute > 0)) {
    return null;
  }
  const chance: number = Math.min(1, (strikes_per_minute * LIGHTNING_SLOT_MS) / 60_000);
  const next = seededStream(atmosphereHash(seed, slot, 0x6c696768));
  if (next() >= chance) {
    return null;
  }
  const offset: number = next() * LIGHTNING_SLOT_MS;
  const heading: number = next() * Math.PI * 2;
  const reach: number = next();
  const distance: number =
    LIGHTNING_MIN_DISTANCE + reach * reach * (LIGHTNING_MAX_DISTANCE - LIGHTNING_MIN_DISTANCE);
  const brightness: number = 0.45 + 0.55 * (1 - reach);
  return {
    slot,
    at_ms: slot * LIGHTNING_SLOT_MS + offset,
    heading,
    distance,
    brightness,
    shape_seed: atmosphereHash(seed, slot, 0x626f6c74),
  };
}

/**
 * Every strike whose moment falls in (from_ms, to_ms] on the world's clock —
 * what a renderer or the thunder asks each frame for the strikes that
 * happened since the last one.
 */
export function getLightningStrikesBetween(
  from_ms: number,
  to_ms: number,
  strikes_per_minute: number,
  seed: number = 0,
): ILightningStrike[] {
  if (!(to_ms > from_ms) || !(strikes_per_minute > 0)) {
    return [];
  }
  const strikes: ILightningStrike[] = [];
  const first: number = Math.floor(from_ms / LIGHTNING_SLOT_MS);
  const last: number = Math.floor(to_ms / LIGHTNING_SLOT_MS);
  // A long gap (a hidden tab) is not worth replaying strike by strike
  const start: number = Math.max(first, last - 8);
  for (let slot = start; slot <= last; slot++) {
    const strike = getLightningStrikeInSlot(slot, strikes_per_minute, seed);
    if (strike && strike.at_ms > from_ms && strike.at_ms <= to_ms) {
      strikes.push(strike);
    }
  }
  return strikes;
}

/**
 * A strike's flash over time since it struck, in [0, 1]: a bright first
 * stroke, a dimmer return stroke and a flicker, then dark.
 */
export function getLightningFlashProfile(since_ms: number): number {
  if (since_ms < 0 || since_ms >= LIGHTNING_FLASH_MS) {
    return 0;
  }
  const t: number = since_ms / LIGHTNING_FLASH_MS;
  const first: number = Math.exp(-since_ms / 45);
  const second: number = since_ms > 130 ? 0.7 * Math.exp(-(since_ms - 130) / 60) : 0;
  const flicker: number = since_ms > 260 ? 0.35 * Math.exp(-(since_ms - 260) / 50) : 0;
  return Math.min(1, Math.max(first, second, flicker) * (1 - t * 0.2));
}

/** How bright the sky is flashing at a moment on the world's clock, in [0, 1]. */
export function getLightningFlash(
  world_time_ms: number,
  strikes_per_minute: number,
  seed: number = 0,
): number {
  if (!(strikes_per_minute > 0)) {
    return 0;
  }
  let flash: number = 0;
  const slot: number = Math.floor(world_time_ms / LIGHTNING_SLOT_MS);
  // A flash can spill over from the slot before
  for (const s of [slot - 1, slot]) {
    const strike = getLightningStrikeInSlot(s, strikes_per_minute, seed);
    if (strike) {
      flash = Math.max(flash, getLightningFlashProfile(world_time_ms - strike.at_ms) * strike.brightness);
    }
  }
  return flash;
}

/** How long after a strike its thunder reaches the viewer, in milliseconds. */
export function getThunderDelayMs(strike: ILightningStrike): number {
  return (strike.distance / THUNDER_SPEED) * 1000;
}
