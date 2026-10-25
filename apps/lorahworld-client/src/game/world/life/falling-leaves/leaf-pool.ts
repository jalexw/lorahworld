// leaf-pool.ts
//
// The falling leaves and petals themselves: a fixed pool of particles held
// as typed arrays (nothing allocated per frame), each born under a canopy
// with its own colour, size, fall speed, sway and tumble rolled from a
// seeded stream. How they move is `leaf-pool-step.ts`.

import { seededStream } from "@/game/world/atmosphere/atmosphere-hash";
import { pickColor } from "../shared/life-colors";
import { FALLING_FOLIAGE_LOOKS, type IFallingFoliageLook } from "./falling-foliage-looks";
import type { ISelectedLeafEmitter } from "./leaf-emitters";

/** How long a leaf lies on the ground before fading, least and most (seconds). */
export const LEAF_LINGER_SECONDS: readonly [number, number] = [2.5, 6];

export interface ILeafPool {
  readonly capacity: number;
  /** 1 while the slot holds a leaf. */
  readonly alive: Uint8Array;
  /** 1 for a petal (drawn from the atlas's petal), 0 for a leaf. */
  readonly petal: Uint8Array;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly z: Float32Array;
  /** The height it comes to rest at, and where that was last sampled. */
  readonly ground: Float32Array;
  readonly ground_x: Float32Array;
  readonly ground_z: Float32Array;
  /** Seconds since it broke off (held still once it lands). */
  readonly age: Float32Array;
  /** Seconds since it landed, or -1 while falling; and how long it lingers there. */
  readonly landed: Float32Array;
  readonly linger: Float32Array;
  readonly fall: Float32Array;
  readonly carry: Float32Array;
  /** Sway: how far, how fast (rad/s), from where in its swing, and which way (heading, radians). */
  readonly sway: Float32Array;
  readonly sway_rate: Float32Array;
  readonly sway_phase: Float32Array;
  readonly sway_heading: Float32Array;
  /** Tumble: about which unit axis, how fast (rad/s); and which way it lies once down. */
  readonly axis_x: Float32Array;
  readonly axis_y: Float32Array;
  readonly axis_z: Float32Array;
  readonly spin: Float32Array;
  readonly rest_yaw: Float32Array;
  readonly size: Float32Array;
  readonly r: Float32Array;
  readonly g: Float32Array;
  readonly b: Float32Array;
  /** How many slots hold a leaf. */
  live: number;
  /** Leaves owed by the emission rate but not yet born. */
  debt: number;
  /** Where the search for a free slot resumes. */
  cursor: number;
  readonly random: () => number;
}

export function createLeafPool(capacity: number, seed: number = 0x6c656166): ILeafPool {
  const f = (): Float32Array => new Float32Array(capacity);
  return {
    capacity,
    alive: new Uint8Array(capacity),
    petal: new Uint8Array(capacity),
    x: f(), y: f(), z: f(),
    ground: f(), ground_x: f(), ground_z: f(),
    age: f(), landed: f(), linger: f(),
    fall: f(), carry: f(),
    sway: f(), sway_rate: f(), sway_phase: f(), sway_heading: f(),
    axis_x: f(), axis_y: f(), axis_z: f(), spin: f(), rest_yaw: f(),
    size: f(), r: f(), g: f(), b: f(),
    live: 0,
    debt: 0,
    cursor: 0,
    random: seededStream(seed),
  };
}

/** Drop every leaf (a world swap). */
export function clearLeafPool(pool: ILeafPool): void {
  pool.alive.fill(0);
  pool.live = 0;
  pool.debt = 0;
}

/** A free slot, or -1 when every slot holds a leaf. */
export function findFreeLeafSlot(pool: ILeafPool): number {
  for (let n = 0; n < pool.capacity; n++) {
    const slot: number = (pool.cursor + n) % pool.capacity;
    if (pool.alive[slot] === 0) {
      pool.cursor = (slot + 1) % pool.capacity;
      return slot;
    }
  }
  return -1;
}

function between(range: readonly [number, number], t: number): number {
  return range[0] + (range[1] - range[0]) * t;
}

/** A new leaf in `slot`, breaking off somewhere under `emitter`'s canopy. */
export function spawnLeaf(pool: ILeafPool, slot: number, emitter: ISelectedLeafEmitter): void {
  const random = pool.random;
  const look: IFallingFoliageLook = FALLING_FOLIAGE_LOOKS[emitter.kind];
  if (pool.alive[slot] === 0) {
    pool.live++;
  }
  pool.alive[slot] = 1;
  pool.petal[slot] = look.petal ? 1 : 0;
  pool.x[slot] = pool.ground_x[slot] = emitter.x + random();
  pool.y[slot] = emitter.y - 0.02;
  pool.z[slot] = pool.ground_z[slot] = emitter.z + random();
  pool.ground[slot] = emitter.ground;
  pool.age[slot] = 0;
  pool.landed[slot] = -1;
  pool.linger[slot] = between(LEAF_LINGER_SECONDS, random());
  pool.fall[slot] = between(look.fall, random());
  pool.carry[slot] = look.carry * (0.8 + 0.4 * random());
  pool.sway[slot] = between(look.sway, random());
  pool.sway_rate[slot] = 1.2 + 1.4 * random();
  pool.sway_phase[slot] = random() * Math.PI * 2;
  pool.sway_heading[slot] = random() * Math.PI * 2;
  // A random tumble axis: a uniform direction on the sphere
  const up: number = random() * 2 - 1;
  const around: number = random() * Math.PI * 2;
  const flat: number = Math.sqrt(1 - up * up);
  pool.axis_x[slot] = flat * Math.cos(around);
  pool.axis_y[slot] = up;
  pool.axis_z[slot] = flat * Math.sin(around);
  pool.spin[slot] = between(look.spin, random());
  pool.rest_yaw[slot] = random() * Math.PI * 2;
  pool.size[slot] = between(look.size, random());
  const [r, g, b] = pickColor(look.colors, random());
  pool.r[slot] = r;
  pool.g[slot] = g;
  pool.b[slot] = b;
}
