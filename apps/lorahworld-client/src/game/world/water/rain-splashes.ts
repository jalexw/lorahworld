// rain-splashes.ts
//
// Raindrops splashing on the ground around the camera: a fixed pool of
// slots, each on its own beat (a period and phase rolled once from a seed).
// Each time a slot's cycle turns over it rolls — from the world's seed, the
// slot and the cycle, so it is deterministic — whether a drop lands this
// time (the rain's chance) and where (a spot in a disc around the camera),
// and finds the surface there (`rainLandingHeight`: the top of the
// column's highest solid block, or the ground — none where it falls into
// water, which rings instead, see `rain-rings.ts`). For the first
// `RAIN_SPLASH_LIFE` seconds of the cycle a little crown of spray bursts
// out over the spot and settles; then the slot waits for its next roll.
// The splash stays where it landed while the camera moves on. Pure: the
// surfaces are sampled through the functions given, and the pool writes
// straight into an instance matrix buffer.

import { atmosphereHash01, seededStream } from "../atmosphere/atmosphere-hash";
import { skySurfaceHeight } from "../atmosphere/shelter/shelter-probe";

/** How many splash slots the pool holds. */
export const RAIN_SPLASH_SLOTS = 300 as const satisfies number;
/** How far from the camera drops splash, world units. */
export const RAIN_SPLASH_RADIUS = 11 as const satisfies number;
/** Each slot's cycle lasts between these, seconds. */
export const RAIN_SPLASH_MIN_PERIOD = 0.45 as const satisfies number;
export const RAIN_SPLASH_MAX_PERIOD = 0.8 as const satisfies number;
/** How long a splash shows, seconds from the start of its slot's cycle. */
export const RAIN_SPLASH_LIFE = 0.22 as const satisfies number;
/** A splash's width as it bursts and as it settles, and its height at the burst, world units. */
export const RAIN_SPLASH_START_WIDTH = 0.04 as const satisfies number;
export const RAIN_SPLASH_END_WIDTH = 0.16 as const satisfies number;
export const RAIN_SPLASH_HEIGHT = 0.07 as const satisfies number;
/** How high the spray hops off the surface at its peak, world units. */
export const RAIN_SPLASH_HOP = 0.05 as const satisfies number;

/** Salts of a slot's three rolls per cycle: whether, which way, how far. */
const SPLASH_ROLL = 0x5b1a54;
const SPLASH_ANGLE = 0x5b1a55;
const SPLASH_DISTANCE = 0x5b1a56;

/** The surfaces a drop may land on. */
export interface IRainSurface {
  /** The terrain's height at (x, z). */
  ground(x: number, z: number): number;
  /** The open water's surface over (x, z), if any. */
  water(x: number, z: number): number | null;
  /** The solid block cells (lattice y, ascending) in the column over (x, z), if any. */
  column(x: number, z: number): readonly number[] | undefined;
}

/** Where a drop falling at (x, z) lands, or null where it falls into water. */
export function rainLandingHeight(surface: IRainSurface, x: number, z: number): number | null {
  const top: number = skySurfaceHeight(surface.column(x, z), surface.ground(x, z));
  const water: number | null = surface.water(x, z);
  return water !== null && water >= top ? null : top;
}

export interface IRainSplashPool {
  readonly count: number;
  /** Each slot's period (seconds) and phase (a share of its period). */
  readonly periods: Float32Array;
  readonly phases: Float32Array;
  /** The cycle each slot last rolled for (-1: roll on the next step). */
  readonly cycles: Float64Array;
  /** Where each slot's drop fell this cycle (x, y, z); y NaN where none splashes. */
  readonly positions: Float32Array;
}

export function createRainSplashPool(count: number = RAIN_SPLASH_SLOTS, seed: number = 0x7a1d5): IRainSplashPool {
  const random = seededStream(seed);
  const periods = new Float32Array(count);
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    periods[i] = RAIN_SPLASH_MIN_PERIOD + random() * (RAIN_SPLASH_MAX_PERIOD - RAIN_SPLASH_MIN_PERIOD);
    phases[i] = random();
  }
  const pool: IRainSplashPool = {
    count,
    periods,
    phases,
    cycles: new Float64Array(count),
    positions: new Float32Array(count * 3),
  };
  resetRainSplashPool(pool);
  return pool;
}

/** Forget every roll, so each slot rolls afresh on the next step (after the rain or a shelter). */
export function resetRainSplashPool(pool: IRainSplashPool): void {
  pool.cycles.fill(-1);
  for (let i = 0; i < pool.count; i++) {
    pool.positions[i * 3 + 1] = Number.NaN;
  }
}

/** A slot's cycle at `time` (seconds), and how far into it, seconds. */
function cycleAt(pool: IRainSplashPool, slot: number, time: number): number {
  return Math.floor(time / pool.periods[slot]! + pool.phases[slot]!);
}

function ageAt(pool: IRainSplashPool, slot: number, time: number): number {
  const cycles: number = time / pool.periods[slot]! + pool.phases[slot]!;
  return (cycles - Math.floor(cycles)) * pool.periods[slot]!;
}

/**
 * Roll every slot whose cycle has turned over since its last roll: a drop
 * lands with probability `chance` somewhere within `RAIN_SPLASH_RADIUS`
 * of (center_x, center_z). Returns how many slots rolled.
 */
export function rollRainSplashes(
  pool: IRainSplashPool,
  time: number,
  chance: number,
  center_x: number,
  center_z: number,
  world_seed: number,
  surface: IRainSurface,
): number {
  let rolled = 0;
  for (let slot = 0; slot < pool.count; slot++) {
    const cycle: number = cycleAt(pool, slot, time);
    if (cycle === pool.cycles[slot]) {
      continue;
    }
    pool.cycles[slot] = cycle;
    rolled++;
    const at: number = slot * 3;
    pool.positions[at + 1] = Number.NaN;
    if (atmosphereHash01(world_seed, slot, cycle, SPLASH_ROLL) >= chance) {
      continue;
    }
    const angle: number = atmosphereHash01(world_seed, slot, cycle, SPLASH_ANGLE) * Math.PI * 2;
    const distance: number = RAIN_SPLASH_RADIUS * Math.sqrt(atmosphereHash01(world_seed, slot, cycle, SPLASH_DISTANCE));
    const x: number = center_x + Math.cos(angle) * distance;
    const z: number = center_z + Math.sin(angle) * distance;
    pool.positions[at] = x;
    pool.positions[at + 2] = z;
    pool.positions[at + 1] = rainLandingHeight(surface, x, z) ?? Number.NaN;
  }
  return rolled;
}

/**
 * Write the splashes showing at `time` as instance matrices (a unit cube
 * scaled into a flat crown, column-major, 16 floats each) packed at the
 * front of `out`; returns how many.
 */
export function writeRainSplashMatrices(pool: IRainSplashPool, time: number, out: Float32Array): number {
  let written = 0;
  for (let slot = 0; slot < pool.count; slot++) {
    const at: number = slot * 3;
    const y: number = pool.positions[at + 1]!;
    if (Number.isNaN(y)) {
      continue;
    }
    const age: number = ageAt(pool, slot, time);
    if (age >= RAIN_SPLASH_LIFE) {
      continue;
    }
    const burst: number = age / RAIN_SPLASH_LIFE;
    const width: number = RAIN_SPLASH_START_WIDTH + (RAIN_SPLASH_END_WIDTH - RAIN_SPLASH_START_WIDTH) * burst;
    const height: number = RAIN_SPLASH_HEIGHT * (1 - burst) + 0.005;
    const base: number = written * 16;
    out.fill(0, base, base + 16);
    out[base] = width;
    out[base + 5] = height;
    out[base + 10] = width;
    out[base + 12] = pool.positions[at]!;
    out[base + 13] = y + height / 2 + RAIN_SPLASH_HOP * Math.sin(Math.PI * burst);
    out[base + 14] = pool.positions[at + 2]!;
    out[base + 15] = 1;
    written++;
  }
  return written;
}

/**
 * The share of slots that splash per cycle for the weather: the rain less
 * its snow, none under cover or under water.
 */
export function rainSplashChance(
  precipitation: number,
  snow: number,
  sheltered: boolean,
  underwater: boolean,
): number {
  if (sheltered || underwater || !Number.isFinite(precipitation)) {
    return 0;
  }
  const rain: number = Math.max(0, precipitation) * (1 - Math.min(1, Math.max(0, snow)));
  return Math.min(1, rain * 0.85);
}
