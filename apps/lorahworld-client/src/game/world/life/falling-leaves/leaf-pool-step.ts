// leaf-pool-step.ts
//
// One frame of the falling leaves: new ones break off the canopies in
// range at a steady rate — several times more while the wind gusts — then
// each leaf falls swaying like a pendulum, carried sideways on the wind,
// until it reaches the ground (or the water) below; there it lies a while
// and fades. A leaf blown well away from where its ground was last found
// asks for the ground again (rarely: once per couple of units drifted).
// Leaves too far from the camera, or too old, are dropped. Pure apart from
// the pool it mutates; allocates nothing.

import { spawnLeaf, findFreeLeafSlot, type ILeafPool } from "./leaf-pool";
import type { ISelectedLeafEmitter } from "./leaf-emitters";

/** Leaves each shedding column lets go per second in still air. */
export const LEAF_RATE_PER_EMITTER = 0.06 as const satisfies number;
/** How many times more fall at the height of a full-strength gust. */
export const LEAF_GUST_BOOST = 2.5 as const satisfies number;
/** Seconds a landed leaf takes to fade away. */
export const LEAF_FADE_SECONDS = 1.2 as const satisfies number;
/** A leaf this far (world units) from where its ground was found looks it up again. */
export const LEAF_GROUND_RESAMPLE_DISTANCE = 2 as const satisfies number;
/** How far above the ground a landed leaf lies (keeps it out of the surface). */
export const LEAF_REST_LIFT = 0.03 as const satisfies number;
/** The most leaves born in one frame (a long frame does not dump a cloud of them). */
export const MAX_LEAF_SPAWNS_PER_FRAME = 6 as const satisfies number;
/** A leaf older than this is dropped wherever it is (seconds). */
export const LEAF_MAX_AGE = 45 as const satisfies number;

export interface ILeafWind {
  readonly x: number;
  readonly z: number;
  /** Units per second, gusts included. */
  readonly speed: number;
  readonly gust: number;
  readonly strength: number;
}

export interface ILeafStepInput {
  readonly emitters: readonly ISelectedLeafEmitter[];
  readonly wind: ILeafWind;
  readonly delta: number;
  readonly camera_x: number;
  readonly camera_z: number;
  /** Leaves further than this from the camera (on the ground plane) are dropped. */
  readonly keep_radius: number;
  /** The resting height at a point, or null if unknown (keeps the old one). */
  readonly groundAt?: (x: number, z: number) => number | null;
}

/** Leaves per second the emitters let go in this wind. */
export function leafEmissionRate(emitter_count: number, wind: ILeafWind): number {
  return emitter_count * LEAF_RATE_PER_EMITTER * (1 + LEAF_GUST_BOOST * wind.gust * wind.strength);
}

function emit(pool: ILeafPool, input: ILeafStepInput): void {
  const { emitters } = input;
  if (emitters.length === 0) {
    pool.debt = 0;
    return;
  }
  pool.debt += leafEmissionRate(emitters.length, input.wind) * Math.max(0, input.delta);
  pool.debt = Math.min(pool.debt, MAX_LEAF_SPAWNS_PER_FRAME);
  while (pool.debt >= 1) {
    pool.debt -= 1;
    const slot: number = findFreeLeafSlot(pool);
    if (slot < 0) {
      pool.debt = 0;
      return;
    }
    const pick: number = Math.min(emitters.length - 1, Math.floor(pool.random() * emitters.length));
    spawnLeaf(pool, slot, emitters[pick]!);
  }
}

function fallLeaf(pool: ILeafPool, i: number, input: ILeafStepInput): void {
  const { wind, delta } = input;
  const age: number = (pool.age[i] = pool.age[i]! + delta);
  const swing: number = age * pool.sway_rate[i]! + pool.sway_phase[i]!;
  // The sway's velocity: the derivative of sway * sin(swing)
  const sway: number = pool.sway[i]! * pool.sway_rate[i]! * Math.cos(swing);
  const heading: number = pool.sway_heading[i]!;
  const carry: number = pool.carry[i]! * wind.speed;
  pool.x[i] = pool.x[i]! + (wind.x * carry + sway * Math.cos(heading)) * delta;
  pool.z[i] = pool.z[i]! + (wind.z * carry + sway * Math.sin(heading)) * delta;
  // Like a pendulum it drops fastest through the bottom of each swing, and a
  // strong gust holds it up a little
  const lift: number = 0.25 * wind.gust * wind.strength;
  pool.y[i] = pool.y[i]! - pool.fall[i]! * Math.max(0.1, 1 + 0.45 * Math.sin(2 * swing) - lift) * delta;

  const groundAt = input.groundAt;
  if (
    groundAt &&
    Math.hypot(pool.x[i]! - pool.ground_x[i]!, pool.z[i]! - pool.ground_z[i]!) >= LEAF_GROUND_RESAMPLE_DISTANCE
  ) {
    pool.ground_x[i] = pool.x[i]!;
    pool.ground_z[i] = pool.z[i]!;
    const ground: number | null = groundAt(pool.x[i]!, pool.z[i]!);
    if (ground !== null) {
      pool.ground[i] = ground;
    }
  }
  if (pool.y[i]! <= pool.ground[i]! + LEAF_REST_LIFT) {
    pool.y[i] = pool.ground[i]! + LEAF_REST_LIFT;
    pool.landed[i] = 0;
  }
}

export function stepLeafPool(pool: ILeafPool, input: ILeafStepInput): void {
  emit(pool, input);
  const delta: number = Math.max(0, input.delta);
  for (let i = 0; i < pool.capacity && pool.live > 0; i++) {
    if (pool.alive[i] === 0) {
      continue;
    }
    if (pool.landed[i]! < 0) {
      fallLeaf(pool, i, input);
    } else {
      pool.landed[i] = pool.landed[i]! + delta;
    }
    const gone: boolean =
      pool.landed[i]! > pool.linger[i]! + LEAF_FADE_SECONDS ||
      pool.age[i]! > LEAF_MAX_AGE ||
      Math.hypot(pool.x[i]! - input.camera_x, pool.z[i]! - input.camera_z) > input.keep_radius;
    if (gone) {
      pool.alive[i] = 0;
      pool.live--;
    }
  }
}
