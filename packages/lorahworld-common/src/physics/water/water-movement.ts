// water-movement.ts
//
// How open water changes a body's movement (see `heightfield/` for where
// water stands). A body is as wet as the fraction of its height under the
// water's surface — its *submersion*, 0 dry to 1 over its head — and the
// wetter it is:
//
// - the slower it walks (wading through the shallows, trudging along the
//   bottom of deep water),
// - the less the water lets it jump, and
// - the more the water holds it up: gravity is mostly cancelled and the
//   water drags on its rise and fall, so it sinks slowly.
//
// Nothing keeps a body afloat: in water deeper than it is tall it sinks to
// the bottom, where it can only walk back out or hop up for a breath where
// the surface is near enough — and drowns where it is not (`breath.ts`).
// The server's simulation and client prediction both step through here.

import type { IWorldCollision } from "../collision/WorldCollision";

/** The walking speed multiplier of a body wholly under water. */
export const WATER_MIN_SPEED_MULTIPLIER = 0.45 as const satisfies number;

/** The fraction of a jump's strength left to a body wholly under water. */
export const WATER_MIN_JUMP_MULTIPLIER = 0.45 as const satisfies number;

/** The fraction of gravity the water cancels on a body wholly under it. */
export const WATER_BUOYANCY = 0.82 as const satisfies number;

/** Per-second drag on vertical speed of a body wholly under water. */
export const WATER_VERTICAL_DRAG = 3 as const satisfies number;

/** The fastest a body wholly under water sinks (or is slowed to on plunging in). */
export const WATER_MAX_SINK_SPEED = 2.5 as const satisfies number;

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.min(Math.max((value - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

/**
 * The fraction (0 to 1) of a body of `height` with its feet at `feet_y`
 * that is under the open water at (x, z).
 */
export function bodySubmersion(
  collision: IWorldCollision,
  x: number,
  z: number,
  feet_y: number,
  height: number,
): number {
  const level = collision.sampleWaterLevel?.(x, z) ?? null;
  if (level === null || !(height > 0)) {
    return 0;
  }
  return Math.min(Math.max((level - feet_y) / height, 0), 1);
}

/**
 * The walking speed multiplier at a submersion (a fraction of the body's
 * height — a character's big head makes it a tall one): ankle-deep costs
 * little, knee-deep about a quarter, waist-deep and over about half.
 */
export function waterSpeedMultiplier(submersion: number): number {
  return 1 - (1 - WATER_MIN_SPEED_MULTIPLIER) * smoothstep(0.03, 0.45, submersion);
}

/** The jump strength multiplier at a submersion: wading up to the knees still jumps freely. */
export function waterJumpMultiplier(submersion: number): number {
  return 1 - (1 - WATER_MIN_JUMP_MULTIPLIER) * smoothstep(0.25, 0.6, submersion);
}

/**
 * A body's vertical speed after one step of gravity in the water at a
 * submersion (for a dry body, plain gravity).
 */
export function applyWaterGravity(
  vy: number,
  gravity: number,
  submersion: number,
  delta_time: number,
): number {
  vy += gravity * (1 - WATER_BUOYANCY * submersion) * delta_time;
  if (submersion <= 0) {
    return vy;
  }
  vy *= Math.exp(-WATER_VERTICAL_DRAG * submersion * delta_time);
  if (submersion >= 0.5) {
    vy = Math.max(vy, -WATER_MAX_SINK_SPEED);
  }
  return vy;
}
