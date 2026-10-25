// dust-motes.ts
//
// Dust hanging in the still air of a cave: a few hundred motes, each
// fixed in the world at a seeded spot and drifting slowly round it on a
// faint draught, wrapped into a box that travels with the camera — so
// walking through the cave moves through the dust (it does not follow
// you), while there is always dust around you. Motes fade out toward the
// box's edge (where they wrap, unseen) and right in front of the eye, and
// glint now and then as if catching the light. Pure; the field is made
// once and read every frame.

import { seededStream } from "@/game/world/atmosphere/atmosphere-hash";
import { smoothstep } from "../shared/life-math";

export const DUST_MOTE_COUNT = 320 as const satisfies number;
/** Width of the box of dust round the camera (world units). */
export const DUST_BOX_SIZE = 12 as const satisfies number;
/** How far a mote strays round its spot (world units). */
export const DUST_WANDER = 0.45 as const satisfies number;
/** The draught: how fast all the dust drifts (units/s), and which way. */
export const DUST_DRAUGHT_SPEED = 0.05 as const satisfies number;
const DUST_DRAUGHT: readonly [number, number, number] = [0.8, -0.1, 0.59];
/** A mote's size across (world units), least and most. */
export const DUST_SIZE: readonly [number, number] = [0.035, 0.07];

export interface IDustField {
  readonly count: number;
  readonly box: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly z: Float32Array;
  readonly rate: Float32Array;
  readonly phase: Float32Array;
  readonly glint_rate: Float32Array;
  readonly size: Float32Array;
}

export function createDustField(
  count: number = DUST_MOTE_COUNT,
  box: number = DUST_BOX_SIZE,
  seed: number = 0x64757374,
): IDustField {
  const random = seededStream(seed);
  const f = (): Float32Array => new Float32Array(count);
  const field: IDustField = {
    count,
    box,
    x: f(),
    y: f(),
    z: f(),
    rate: f(),
    phase: f(),
    glint_rate: f(),
    size: f(),
  };
  for (let i = 0; i < count; i++) {
    field.x[i] = (random() - 0.5) * box;
    field.y[i] = (random() - 0.5) * box;
    field.z[i] = (random() - 0.5) * box;
    field.rate[i] = 0.08 + 0.17 * random();
    field.phase[i] = random() * Math.PI * 2;
    field.glint_rate[i] = 0.3 + 0.9 * random();
    field.size[i] = DUST_SIZE[0] + (DUST_SIZE[1] - DUST_SIZE[0]) * random();
  }
  return field;
}

/** `value` wrapped into [-box / 2, box / 2). */
export function wrapCentered(value: number, box: number): number {
  return value - box * Math.floor(value / box + 0.5);
}

export interface IDustMoteSample {
  x: number;
  y: number;
  z: number;
  /** In [0, 1]: 0 nothing to draw. */
  alpha: number;
}

export function createDustMoteSample(): IDustMoteSample {
  return { x: 0, y: 0, z: 0, alpha: 0 };
}

/** Mote `i` at `time`, wrapped into the box round the camera. */
export function sampleDustMote(
  field: IDustField,
  i: number,
  time: number,
  camera_x: number,
  camera_y: number,
  camera_z: number,
  out: IDustMoteSample,
): IDustMoteSample {
  const t: number = time * field.rate[i]! + field.phase[i]!;
  const draught: number = time * DUST_DRAUGHT_SPEED;
  const x: number = field.x[i]! + DUST_WANDER * Math.sin(t) + DUST_DRAUGHT[0] * draught;
  const y: number = field.y[i]! + DUST_WANDER * 0.6 * Math.sin(t * 0.7 + 1.3) + DUST_DRAUGHT[1] * draught;
  const z: number = field.z[i]! + DUST_WANDER * Math.cos(t * 0.9) + DUST_DRAUGHT[2] * draught;
  const box: number = field.box;
  const dx: number = wrapCentered(x - camera_x, box);
  const dy: number = wrapCentered(y - camera_y, box);
  const dz: number = wrapCentered(z - camera_z, box);
  out.x = camera_x + dx;
  out.y = camera_y + dy;
  out.z = camera_z + dz;
  const distance: number = Math.hypot(dx, dy, dz);
  const shown: number = (1 - smoothstep(box * 0.3, box * 0.48, distance)) * smoothstep(0.3, 1.2, distance);
  const glint: number = Math.pow(0.5 + 0.5 * Math.sin(time * field.glint_rate[i]! + field.phase[i]! * 3), 4);
  out.alpha = shown * (0.4 + 0.6 * glint);
  return out;
}
