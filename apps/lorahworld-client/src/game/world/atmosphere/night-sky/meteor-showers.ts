// meteor-showers.ts
//
// How many shooting stars fall, and the nights they fall thickest. An
// ordinary clear night has `SHOOTING_STARS_PER_MINUTE`; one night in
// `METEOR_SHOWER_NIGHTS_ONE_IN` — rolled per night from the world's seed,
// so every player in a world shares it — is a meteor shower, with
// `METEOR_SHOWER_RATE_MULTIPLIER` times as many, all flying out from one
// radiant point that night picks. Pure; `shooting-stars.ts` rolls the
// meteors themselves.

import { atmosphereHash, atmosphereHash01 } from "../atmosphere-hash";
import { getNightIndex } from "./night-index";

/** Shooting stars per real minute on an ordinary night. */
export const SHOOTING_STARS_PER_MINUTE = 1.5 as const satisfies number;
/** How many times as many fall on a meteor shower night. */
export const METEOR_SHOWER_RATE_MULTIPLIER = 10 as const satisfies number;
/** One night in this many, on average, is a meteor shower. */
export const METEOR_SHOWER_NIGHTS_ONE_IN = 6 as const satisfies number;

/** Elevations a shower's radiant sits between, and how far from it its meteors start. */
export const METEOR_SHOWER_RADIANT_MIN_ELEVATION: number = (35 * Math.PI) / 180;
export const METEOR_SHOWER_RADIANT_MAX_ELEVATION: number = (65 * Math.PI) / 180;
export const METEOR_SHOWER_MIN_SPREAD = 0.12 as const satisfies number;
export const METEOR_SHOWER_MAX_SPREAD = 0.9 as const satisfies number;

// Salts keeping each of the dice apart
const SHOWER_NIGHT_SALT = 0x51ed27 as const satisfies number;
const RADIANT_SALT = 0x2f6b1d as const satisfies number;

/** A mutable direction, for the radiant. */
export interface IDirection {
  x: number;
  y: number;
  z: number;
}

/** Whether night `night` (see `getNightIndex`) is a meteor shower. */
export function isMeteorShowerNightIndex(night: number, seed: number): boolean {
  return atmosphereHash(seed, night, SHOWER_NIGHT_SALT) % METEOR_SHOWER_NIGHTS_ONE_IN === 0;
}

/** Whether the night the clock is in is a meteor shower night. */
export function isMeteorShowerNight(world_time_ms: number, day_length_ms: number, seed: number): boolean {
  return isMeteorShowerNightIndex(getNightIndex(world_time_ms, day_length_ms), seed);
}

/** Shooting stars per real minute the night the clock is in. */
export function getShootingStarsPerMinute(world_time_ms: number, day_length_ms: number, seed: number): number {
  return isMeteorShowerNight(world_time_ms, day_length_ms, seed)
    ? SHOOTING_STARS_PER_MINUTE * METEOR_SHOWER_RATE_MULTIPLIER
    : SHOOTING_STARS_PER_MINUTE;
}

/** Write a unit direction at an elevation and an azimuth (0 north, π/2 east). */
function writeSkyDirection(elevation: number, azimuth: number, out: IDirection): IDirection {
  const across: number = Math.cos(elevation);
  out.x = across * Math.sin(azimuth);
  out.y = Math.sin(elevation);
  out.z = -across * Math.cos(azimuth);
  return out;
}

/** Night `night`'s meteor shower radiant: the point its meteors fly out from. */
export function writeMeteorShowerRadiant(night: number, seed: number, out: IDirection): IDirection {
  const elevation: number =
    METEOR_SHOWER_RADIANT_MIN_ELEVATION +
    (METEOR_SHOWER_RADIANT_MAX_ELEVATION - METEOR_SHOWER_RADIANT_MIN_ELEVATION) *
      atmosphereHash01(seed, night, RADIANT_SALT, 1);
  return writeSkyDirection(elevation, 2 * Math.PI * atmosphereHash01(seed, night, RADIANT_SALT, 2), out);
}
