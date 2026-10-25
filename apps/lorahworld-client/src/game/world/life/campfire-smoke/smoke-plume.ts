// smoke-plume.ts
//
// A campfire's smoke and embers, puff by puff and spark by spark, as pure
// functions of the fire, the particle's index and the clock — no state
// kept between frames. Each puff loops on its own lifetime: it leaves the
// flames small and faint, swells and thins as it rises, curls aside and
// leans downwind (further the older it is, so the column bends), and
// fades out on top. Embers pop up from the logs on their own short beats,
// slowing as they rise, winking as they cool from yellow to red; not every
// beat throws one, so they come irregularly.

import { atmosphereHash01 } from "@/game/world/atmosphere/atmosphere-hash";
import { smoothstep } from "../shared/life-math";
import type { ISmokeSource } from "./smoke-sources";

export const SMOKE_PUFFS_PER_FIRE = 18 as const satisfies number;
export const EMBERS_PER_FIRE = 10 as const satisfies number;
/** A puff's life, least and most (seconds), and how fast it rises (units/s). */
export const SMOKE_PUFF_LIFETIME: readonly [number, number] = [4, 6];
export const SMOKE_RISE_SPEED = 0.95 as const satisfies number;
/** Where puffs leave the fire (over the flame tips) and embers (from the logs), above its floor. */
export const SMOKE_BASE_HEIGHT = 0.55 as const satisfies number;
export const EMBER_BASE_HEIGHT = 0.25 as const satisfies number;
/** The share of the wind's speed smoke is carried at, once it has caught it. */
export const SMOKE_WIND_CARRY = 0.4 as const satisfies number;
/** A puff's size across, leaving the fire and at the top (world units). */
export const SMOKE_SIZE: readonly [number, number] = [0.35, 1.9];
export const SMOKE_OPACITY = 0.38 as const satisfies number;
/** An ember's size across (world units) and the share of its beats that throw one. */
export const EMBER_SIZE = 0.07 as const satisfies number;
export const EMBER_CHANCE = 0.65 as const satisfies number;

export interface IPlumeWind {
  readonly x: number;
  readonly z: number;
  readonly speed: number;
  readonly strength: number;
}

export interface IPlumeSample {
  x: number;
  y: number;
  z: number;
  size: number;
  /** In [0, 1]: 0 nothing to draw. */
  alpha: number;
  /** How far through its life, in [0, 1). */
  age_share: number;
}

export function createPlumeSample(): IPlumeSample {
  return { x: 0, y: 0, z: 0, size: 0, alpha: 0, age_share: 0 };
}

function hash(source: ISmokeSource, index: number, cycle: number, salt: number): number {
  return atmosphereHash01(source.seed, index, cycle, salt);
}

export function sampleSmokePuff(
  source: ISmokeSource,
  puff: number,
  time: number,
  wind: IPlumeWind,
  out: IPlumeSample,
): IPlumeSample {
  const life: number =
    SMOKE_PUFF_LIFETIME[0] + (SMOKE_PUFF_LIFETIME[1] - SMOKE_PUFF_LIFETIME[0]) * hash(source, puff, 0, 1);
  const cycle: number = time / life + puff / SMOKE_PUFFS_PER_FIRE + hash(source, puff, 0, 2) * 0.3;
  const n: number = Math.floor(cycle);
  const u: number = cycle - n;
  const age: number = u * life;
  // Each round leaves from a slightly different spot and curls its own way
  const curl: number = 0.4 * u;
  const turn: number = hash(source, puff, n, 3) * Math.PI * 2 + age * 0.4;
  const lean: number = wind.speed * SMOKE_WIND_CARRY * age * (0.35 + 0.65 * u);
  out.x = source.x + (hash(source, puff, n, 4) - 0.5) * 0.2 + Math.cos(turn) * curl + wind.x * lean;
  out.z = source.z + (hash(source, puff, n, 5) - 0.5) * 0.2 + Math.sin(turn) * curl + wind.z * lean;
  out.y = source.y + SMOKE_BASE_HEIGHT + SMOKE_RISE_SPEED * age * (1 - 0.3 * u) * (1 - 0.35 * wind.strength);
  out.size = (SMOKE_SIZE[0] + (SMOKE_SIZE[1] - SMOKE_SIZE[0]) * u) * (0.85 + 0.3 * hash(source, puff, n, 6));
  out.alpha = SMOKE_OPACITY * smoothstep(0, 0.1, u) * (1 - smoothstep(0.45, 1, u));
  out.age_share = u;
  return out;
}

export function sampleEmber(
  source: ISmokeSource,
  ember: number,
  time: number,
  wind: IPlumeWind,
  out: IPlumeSample,
): IPlumeSample {
  const life: number = 0.9 + 1.5 * hash(source, ember, 0, 11);
  const cycle: number = time / life + hash(source, ember, 0, 12);
  const n: number = Math.floor(cycle);
  const u: number = cycle - n;
  const age: number = u * life;
  out.age_share = u;
  if (hash(source, ember, n, 13) >= EMBER_CHANCE) {
    out.alpha = 0;
    return out;
  }
  const rise: number = 0.9 + 1.1 * hash(source, ember, n, 14);
  const wobble: number = hash(source, ember, n, 15) * Math.PI * 2;
  const drift: number = wind.speed * 0.3 * age;
  out.x = source.x + (hash(source, ember, n, 16) - 0.5) * 0.36 + 0.08 * Math.sin(age * 9 + wobble) + wind.x * drift;
  out.z = source.z + (hash(source, ember, n, 17) - 0.5) * 0.36 + 0.08 * Math.cos(age * 7 + wobble) + wind.z * drift;
  // Slowing as it rises (and never falling back below the logs)
  out.y = source.y + EMBER_BASE_HEIGHT + Math.max(0, rise * age - 0.45 * age * age);
  out.size = EMBER_SIZE;
  const wink: number = 0.65 + 0.35 * Math.sin(age * 31 + wobble);
  out.alpha = smoothstep(0, 0.05, u) * (1 - smoothstep(0.55, 1, u)) * wink;
  return out;
}
