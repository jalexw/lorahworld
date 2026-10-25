// shooting-stars.ts
//
// When and where shooting stars fall, as a pure function of the world and
// its clock, so every player in a world sees the same meteor streak over
// the same hill at the same moment. Time is cut into slots of
// `SHOOTING_STAR_SLOT_MS`, each with a few lanes; each lane's dice
// (`atmosphereHash` of the world's seed, the slot and the lane) decide
// whether a meteor starts in it and, if so, when within the slot, where on
// the sky (above `SHOOTING_STAR_MIN_ELEVATION`), which way it flies, how
// far, for how long and how brightly. A meteor lasts less than a slot, so
// at any instant only this slot's lanes and the last's can be burning —
// several at once now and then. Some nights (one in
// `METEOR_SHOWER_NIGHTS_ONE_IN`, rolled per night) are meteor showers:
// `METEOR_SHOWER_RATE_MULTIPLIER` times the rate, every meteor flying out
// from that night's radiant (`meteor-showers.ts`). Allocates nothing: the
// sampler writes into records the caller owns.

import { atmosphereHash01 } from "../atmosphere-hash";
import { getNightIndex } from "./night-index";
import {
  METEOR_SHOWER_MAX_SPREAD,
  METEOR_SHOWER_MIN_SPREAD,
  METEOR_SHOWER_RATE_MULTIPLIER,
  SHOOTING_STARS_PER_MINUTE,
  isMeteorShowerNightIndex,
  writeMeteorShowerRadiant,
  type IDirection,
} from "./meteor-showers";

export * from "./meteor-showers";

export const SHOOTING_STAR_SLOT_MS = 2000 as const satisfies number;
export const SHOOTING_STAR_LANES = 3 as const satisfies number;
/** How many can burn at once: this slot's lanes and the last's. */
export const MAX_ACTIVE_SHOOTING_STARS: number = 2 * SHOOTING_STAR_LANES;

/** Elevations a meteor may start between (radians). */
export const SHOOTING_STAR_MIN_ELEVATION: number = (20 * Math.PI) / 180;
export const SHOOTING_STAR_MAX_ELEVATION: number = (75 * Math.PI) / 180;
/** How long a meteor burns (ms) and how far it flies across the sky (radians). */
export const SHOOTING_STAR_MIN_DURATION_MS = 400 as const satisfies number;
export const SHOOTING_STAR_MAX_DURATION_MS = 1200 as const satisfies number;
export const SHOOTING_STAR_MIN_LENGTH = 0.12 as const satisfies number;
export const SHOOTING_STAR_MAX_LENGTH = 0.42 as const satisfies number;
// Salt keeping the meteors' dice apart from the sky's others
const METEOR_SALT = 0x6c8e94 as const satisfies number;

/** A shooting star: where it starts, which way and how far it flies, and how far along it is. */
export interface IShootingStar {
  /** Unit direction it starts from. */
  start_x: number;
  start_y: number;
  start_z: number;
  /** Unit direction it flies in, along the sky (perpendicular to the start). */
  tangent_x: number;
  tangent_y: number;
  tangent_z: number;
  /** How far it flies across the sky, in radians. */
  length: number;
  /** World time it starts at, and how long it burns, in ms. */
  start_ms: number;
  duration_ms: number;
  /** Its peak brightness, in (0, 1]. */
  brightness: number;
  /** How far through its flight it is, in [0, 1). */
  progress: number;
}

export function createShootingStar(): IShootingStar {
  return {
    start_x: 0, start_y: 1, start_z: 0,
    tangent_x: 1, tangent_y: 0, tangent_z: 0,
    length: 0, start_ms: 0, duration_ms: 1, brightness: 0, progress: 0,
  };
}

const radiant: IDirection = { x: 0, y: 1, z: 0 };

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Die `k` of a slot's lane, in [0, 1). */
function laneDie(seed: number, slot: number, lane: number, k: number): number {
  return atmosphereHash01(seed, slot, lane, METEOR_SALT + k);
}

/**
 * Roll lane `lane` of slot `slot`: whether a meteor starts in it and, if
 * one does, write it into `out` (progress untouched) and return true.
 */
export function rollShootingStar(
  slot: number,
  lane: number,
  day_length_ms: number,
  seed: number,
  out: IShootingStar,
): boolean {
  const slot_start_ms: number = slot * SHOOTING_STAR_SLOT_MS;
  const night: number = getNightIndex(slot_start_ms, day_length_ms);
  const shower: boolean = isMeteorShowerNightIndex(night, seed);
  const per_minute: number = SHOOTING_STARS_PER_MINUTE * (shower ? METEOR_SHOWER_RATE_MULTIPLIER : 1);
  const chance: number = (per_minute / 60_000) * (SHOOTING_STAR_SLOT_MS / SHOOTING_STAR_LANES);
  if (laneDie(seed, slot, lane, 0) >= chance) {
    return false;
  }
  const min_y: number = Math.sin(SHOOTING_STAR_MIN_ELEVATION);
  let ax: number;
  let ay: number;
  let az: number;
  let tx: number;
  let ty: number;
  let tz: number;
  if (shower) {
    // Out from the radiant: start a little way from it, fly straight away
    writeMeteorShowerRadiant(night, seed, radiant);
    const spread: number = lerp(METEOR_SHOWER_MIN_SPREAD, METEOR_SHOWER_MAX_SPREAD, laneDie(seed, slot, lane, 1));
    const bearing: number = 2 * Math.PI * laneDie(seed, slot, lane, 2);
    const across: number = Math.hypot(radiant.x, radiant.z);
    // The radiant's horizontal (h) and upward (v) tangents
    const hx: number = radiant.z / across;
    const hz: number = -radiant.x / across;
    const vx: number = radiant.y * hz;
    const vy: number = radiant.z * hx - radiant.x * hz;
    const vz: number = -radiant.y * hx;
    const c: number = Math.cos(spread);
    const s: number = Math.sin(spread);
    const cb: number = Math.cos(bearing);
    const sb: number = Math.sin(bearing);
    ax = radiant.x * c + (cb * hx + sb * vx) * s;
    ay = radiant.y * c + sb * vy * s;
    az = radiant.z * c + (cb * hz + sb * vz) * s;
    if (ay < min_y) {
      return false;
    }
    const dot: number = ax * radiant.x + ay * radiant.y + az * radiant.z;
    tx = ax * dot - radiant.x;
    ty = ay * dot - radiant.y;
    tz = az * dot - radiant.z;
  } else {
    // Anywhere in the band above the horizon, flying mostly downward
    ay = lerp(min_y, Math.sin(SHOOTING_STAR_MAX_ELEVATION), laneDie(seed, slot, lane, 1));
    const across: number = Math.sqrt(1 - ay * ay);
    const azimuth: number = 2 * Math.PI * laneDie(seed, slot, lane, 2);
    ax = across * Math.sin(azimuth);
    az = -across * Math.cos(azimuth);
    const hx: number = az / across;
    const hz: number = -ax / across;
    const heading: number = -Math.PI / 2 + (laneDie(seed, slot, lane, 3) - 0.5) * 2.4;
    const ch: number = Math.cos(heading);
    const sh: number = Math.sin(heading);
    tx = ch * hx + sh * ay * hz;
    ty = sh * (az * hx - ax * hz);
    tz = ch * hz - sh * ay * hx;
  }
  const t_length: number = Math.hypot(tx, ty, tz);
  out.start_x = ax;
  out.start_y = ay;
  out.start_z = az;
  out.tangent_x = tx / t_length;
  out.tangent_y = ty / t_length;
  out.tangent_z = tz / t_length;
  out.length = lerp(SHOOTING_STAR_MIN_LENGTH, SHOOTING_STAR_MAX_LENGTH, laneDie(seed, slot, lane, 4));
  out.duration_ms = lerp(
    SHOOTING_STAR_MIN_DURATION_MS,
    SHOOTING_STAR_MAX_DURATION_MS,
    laneDie(seed, slot, lane, 5),
  );
  out.start_ms = slot_start_ms + (SHOOTING_STAR_SLOT_MS - out.duration_ms / 2) * laneDie(seed, slot, lane, 6);
  const glint: number = laneDie(seed, slot, lane, 7);
  out.brightness = 0.4 + 0.6 * glint * glint;
  return true;
}

/**
 * Every shooting star burning at `world_time_ms`, written into `out` (at
 * most `out.length` of them, which `MAX_ACTIVE_SHOOTING_STARS` always
 * fits); returns how many.
 */
export function sampleShootingStars(
  world_time_ms: number,
  day_length_ms: number,
  seed: number,
  out: readonly IShootingStar[],
): number {
  const slot: number = Math.floor(world_time_ms / SHOOTING_STAR_SLOT_MS);
  let count: number = 0;
  for (let s = slot - 1; s <= slot; s++) {
    for (let lane = 0; lane < SHOOTING_STAR_LANES && count < out.length; lane++) {
      const star: IShootingStar = out[count]!;
      if (!rollShootingStar(s, lane, day_length_ms, seed, star)) {
        continue;
      }
      const progress: number = (world_time_ms - star.start_ms) / star.duration_ms;
      if (progress >= 0 && progress < 1) {
        star.progress = progress;
        count++;
      }
    }
  }
  return count;
}
