// spray-plume.ts
//
// A fountain's play, drop by drop, as pure functions of the fountain, the
// drop's index and the clock — no state kept between frames, like the
// campfire's smoke. Jet drops leave the top of the jet over the spout, climb
// and fall back on a ballistic arc (a little downwind), landing in the bowl
// if they fall short and in the basin's pool if they carry; spill drops
// slide down the streams falling from the bowl's lip, quickening as they
// go; splashes hop up off the pool where the spill lands and fade.
// Every drop loops on its own lifetime and turns a new way each round.

import { atmosphereHash01 } from "@/game/world/atmosphere/atmosphere-hash";
import {
  FOUNTAIN_BOWL_HEIGHT,
  FOUNTAIN_BOWL_RADIUS,
  FOUNTAIN_JET_TOP,
  FOUNTAIN_POOL_HEIGHT,
  FOUNTAIN_POOL_RADIUS,
  FOUNTAIN_SPILL_STREAM_ANGLE,
  FOUNTAIN_SPILL_STREAMS,
} from "@/game/world/blocks/fountain-block-profile";
import { smoothstep } from "../shared/life-math";
import type { IFountainSource } from "./fountain-sources";

export const JET_DROPS_PER_FOUNTAIN = 24 as const satisfies number;
export const SPILL_DROPS_PER_FOUNTAIN = 14 as const satisfies number;
export const SPLASHES_PER_FOUNTAIN = 8 as const satisfies number;

/** How hard the spray falls back (units/s²): gentler than a body's, so the arcs read. */
export const SPRAY_GRAVITY = 5.5 as const satisfies number;
/** A jet drop's speed up, and out from the jet, at launch (least, most; units/s). */
export const JET_LAUNCH_SPEED: readonly [number, number] = [1.3, 1.75];
export const JET_SPREAD_SPEED: readonly [number, number] = [0.1, 0.4];
/** The share of the wind's speed a falling drop is carried at, per second squared aloft. */
export const SPRAY_WIND_CARRY = 0.03 as const satisfies number;
/** Sizes across (world units). */
export const JET_DROP_SIZE = 0.05 as const satisfies number;
export const SPILL_DROP_SIZE = 0.04 as const satisfies number;
export const SPLASH_SIZE: readonly [number, number] = [0.03, 0.08];
/** How opaque the drops are at their brightest. */
export const SPRAY_OPACITY = 0.85 as const satisfies number;
/** The share of a splash's beats that throw one. */
export const SPLASH_CHANCE = 0.7 as const satisfies number;

/** Where the spill leaves the bowl's lip and lands in the pool (radius, height over the floor). */
const SPILL_FROM: readonly [number, number] = [FOUNTAIN_BOWL_RADIUS + 0.01, FOUNTAIN_BOWL_HEIGHT + 0.02];
const SPILL_TO: readonly [number, number] = [FOUNTAIN_BOWL_RADIUS + 0.085, FOUNTAIN_POOL_HEIGHT];

export interface ISprayWind {
  readonly x: number;
  readonly z: number;
  readonly speed: number;
}

export interface ISpraySample {
  x: number;
  y: number;
  z: number;
  size: number;
  /** In [0, 1]: 0 nothing to draw. */
  alpha: number;
}

export function createSpraySample(): ISpraySample {
  return { x: 0, y: 0, z: 0, size: 0, alpha: 0 };
}

function hash(source: IFountainSource, index: number, cycle: number, salt: number): number {
  return atmosphereHash01(source.seed, index, cycle, salt);
}

function lerp([from, to]: readonly [number, number], t: number): number {
  return from + (to - from) * t;
}

/** Seconds until a drop launched at `up` from `from` falls to `to` (both over the floor). */
function fallTime(up: number, from: number, to: number): number {
  return (up + Math.sqrt(up * up + 2 * SPRAY_GRAVITY * Math.max(0, from - to))) / SPRAY_GRAVITY;
}

/**
 * A jet drop's flight: its launch speeds (the same every round) and how long
 * it is aloft — until it lands in the bowl, or, carrying past the bowl's
 * rim, in the pool below.
 */
export function jetDropFlight(source: IFountainSource, drop: number): { up: number; out: number; seconds: number } {
  const up: number = lerp(JET_LAUNCH_SPEED, hash(source, drop, 0, 1));
  const out: number = lerp(JET_SPREAD_SPEED, hash(source, drop, 0, 2));
  const to_bowl: number = fallTime(up, FOUNTAIN_JET_TOP, FOUNTAIN_BOWL_HEIGHT);
  const in_bowl: boolean = out * to_bowl < FOUNTAIN_BOWL_RADIUS - 0.03;
  return { up, out, seconds: in_bowl ? to_bowl : fallTime(up, FOUNTAIN_JET_TOP, FOUNTAIN_POOL_HEIGHT) };
}

export function sampleJetDrop(
  source: IFountainSource,
  drop: number,
  time: number,
  wind: ISprayWind,
  out: ISpraySample,
): ISpraySample {
  const flight = jetDropFlight(source, drop);
  const cycle: number = time / flight.seconds + hash(source, drop, 0, 3);
  const n: number = Math.floor(cycle);
  const u: number = cycle - n;
  const t: number = u * flight.seconds;
  const heading: number = hash(source, drop, n, 4) * Math.PI * 2;
  const drift: number = wind.speed * SPRAY_WIND_CARRY * t * t;
  out.x = source.x + Math.cos(heading) * flight.out * t + wind.x * drift;
  out.z = source.z + Math.sin(heading) * flight.out * t + wind.z * drift;
  out.y = source.y + FOUNTAIN_JET_TOP + flight.up * t - 0.5 * SPRAY_GRAVITY * t * t;
  out.size = JET_DROP_SIZE * (0.75 + 0.5 * hash(source, drop, n, 5));
  out.alpha = SPRAY_OPACITY * smoothstep(0, 0.06, u) * (1 - smoothstep(0.9, 1, u));
  return out;
}

export function sampleSpillDrop(
  source: IFountainSource,
  drop: number,
  time: number,
  out: ISpraySample,
): ISpraySample {
  const life: number = 0.4 + 0.25 * hash(source, drop, 0, 11);
  const cycle: number = time / life + hash(source, drop, 0, 12);
  const n: number = Math.floor(cycle);
  const u: number = cycle - n;
  // Quickening as it falls
  const s: number = u * u;
  // Down one of the streams, somewhere across its width
  const stream: number = Math.floor(hash(source, drop, n, 13) * FOUNTAIN_SPILL_STREAMS);
  const heading: number =
    (stream / FOUNTAIN_SPILL_STREAMS) * Math.PI * 2 + hash(source, drop, n, 14) * FOUNTAIN_SPILL_STREAM_ANGLE;
  const radius: number = SPILL_FROM[0] + (SPILL_TO[0] - SPILL_FROM[0]) * s;
  out.x = source.x + Math.cos(heading) * radius;
  out.z = source.z + Math.sin(heading) * radius;
  out.y = source.y + SPILL_FROM[1] + (SPILL_TO[1] - SPILL_FROM[1]) * s;
  out.size = SPILL_DROP_SIZE;
  out.alpha = SPRAY_OPACITY * 0.8 * smoothstep(0, 0.1, u) * (1 - smoothstep(0.85, 1, u));
  return out;
}

export function sampleSplash(
  source: IFountainSource,
  splash: number,
  time: number,
  out: ISpraySample,
): ISpraySample {
  const life: number = 0.35 + 0.25 * hash(source, splash, 0, 21);
  const cycle: number = time / life + hash(source, splash, 0, 22);
  const n: number = Math.floor(cycle);
  const u: number = cycle - n;
  if (hash(source, splash, n, 23) >= SPLASH_CHANCE) {
    out.alpha = 0;
    return out;
  }
  const heading: number = hash(source, splash, n, 24) * Math.PI * 2;
  const radius: number = SPILL_TO[0] + (FOUNTAIN_POOL_RADIUS - 0.03 - SPILL_TO[0]) * hash(source, splash, n, 25);
  out.x = source.x + Math.cos(heading) * radius;
  out.z = source.z + Math.sin(heading) * radius;
  out.y = source.y + FOUNTAIN_POOL_HEIGHT + 0.1 * Math.sin(Math.PI * u);
  out.size = lerp(SPLASH_SIZE, u);
  out.alpha = SPRAY_OPACITY * 0.7 * (1 - smoothstep(0.4, 1, u));
  return out;
}

/** The drops' colour: sunlit white-blue by day, a cool moonlit blue by night. */
export function sprayShade(daylight: number, out: [number, number, number]): [number, number, number] {
  const day: number = Math.max(0, Math.min(1, daylight));
  out[0] = 0.42 + (0.86 - 0.42) * day;
  out[1] = 0.52 + (0.95 - 0.52) * day;
  out[2] = 0.7 + (1 - 0.7) * day;
  return out;
}
