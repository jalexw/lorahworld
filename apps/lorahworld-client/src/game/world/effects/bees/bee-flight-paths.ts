// bee-flight-paths.ts
//
// The shapes a bee's flight is built from: where it leaves and meets its
// hive and a flower, the curved leg between them, the hover over a flower
// head, the lazy loop round a hive with no flowers near, and the buzzing
// wobble laid over all of them. Each is a pure function of a progress
// fraction and the clock that writes into a caller's point, so the frame
// loop allocates nothing.

import {
  blockCellCenter,
  blockCellMinCorner,
  type BlockCellPosition,
} from "@lorahworld/common/Blocks";

/** A mutable world-space point the path functions write into. */
export interface IBeePoint {
  x: number;
  y: number;
  z: number;
}

/** How high over its cell's floor a bee hovers at a flower's head. */
export const BEE_FLOWER_HOVER_HEIGHT = 0.7 as const satisfies number;

/** How much a leg bows up at its middle: a base plus a share of its length, capped. */
export const BEE_ARC_BASE_LIFT = 0.2 as const satisfies number;
export const BEE_ARC_LIFT_PER_UNIT = 0.1 as const satisfies number;
export const BEE_ARC_MAX_LIFT = 0.8 as const satisfies number;
/** How far a leg may bow sideways at its middle, per unit of its length. */
export const BEE_ARC_SWAY_PER_UNIT = 0.25 as const satisfies number;

/** A hovering bee's little circles over the flower head, and its bob. */
export const BEE_HOVER_RADIUS = 0.12 as const satisfies number;
export const BEE_HOVER_BOB = 0.06 as const satisfies number;

/** The loop round a flowerless hive: its radius range, climb and bob. */
export const BEE_ORBIT_MIN_RADIUS = 0.7 as const satisfies number;
export const BEE_ORBIT_MAX_RADIUS = 1.1 as const satisfies number;
export const BEE_ORBIT_LIFT = 0.2 as const satisfies number;
export const BEE_ORBIT_BOB = 0.2 as const satisfies number;
/** How much the loop's radius breathes in and out as the bee circles. */
export const BEE_ORBIT_BREATHE = 0.12 as const satisfies number;
/** Radians per second round the hive. */
export const BEE_ORBIT_ANGULAR_SPEED = 1.6 as const satisfies number;
/** Share of an outing spent spiralling out (and again spiralling back in). */
export const BEE_ORBIT_SPIRAL_SHARE = 0.2 as const satisfies number;

/** The buzz: how far (per axis) a bee jitters off its path. */
export const BEE_WOBBLE_AMPLITUDE = 0.035 as const satisfies number;

/** Share of a leg's progress that runs at a steady pace (the rest eases). */
const BEE_EASE_LINEAR_SHARE = 0.35;

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function smooth(value: number): number {
  return 0.5 - 0.5 * Math.cos(Math.PI * clamp01(value));
}

/** The middle of a hive's cell: where its bees vanish into it and come out of it. */
export function writeBeeHiveCentre(hive: BlockCellPosition, out: IBeePoint): IBeePoint {
  out.x = blockCellCenter(hive[0]);
  out.y = blockCellCenter(hive[1]);
  out.z = blockCellCenter(hive[2]);
  return out;
}

/** Where a bee hovers over a flower: above the middle of its cell, at the flower's head. */
export function writeBeeFlowerHead(flower: BlockCellPosition, out: IBeePoint): IBeePoint {
  out.x = blockCellCenter(flower[0]);
  out.y = blockCellMinCorner(flower[1]) + BEE_FLOWER_HOVER_HEIGHT;
  out.z = blockCellCenter(flower[2]);
  return out;
}

/**
 * Progress along a leg for a time fraction `u` (0..1): a smoothstep blended
 * with a steady pace, so a bee speeds up out of the hive and slows over the
 * flower without ever quite stopping (its heading stays defined).
 */
export function beeFlightEase(u: number): number {
  const t: number = clamp01(u);
  return BEE_EASE_LINEAR_SHARE * t + (1 - BEE_EASE_LINEAR_SHARE) * smooth(t);
}

/** How high a leg of this length bows up at its middle. */
export function beeArcLift(distance: number): number {
  return Math.min(BEE_ARC_MAX_LIFT, BEE_ARC_BASE_LIFT + BEE_ARC_LIFT_PER_UNIT * distance);
}

/**
 * The point `s` (0..1) along a gently curved leg from `from` to `to`: the
 * straight line bowed up by `lift` and sideways (horizontally, square to the
 * line) by `sway` at its middle, tapering to nothing at both ends. The lift
 * only ever raises the path above the straight line, which keeps bees out of
 * the ground between a hive in a tree and a flower on the floor.
 */
export function writeBeeArcPoint(
  from: IBeePoint,
  to: IBeePoint,
  lift: number,
  sway: number,
  s: number,
  out: IBeePoint,
): IBeePoint {
  const bow: number = 4 * s * (1 - s);
  const dx: number = to.x - from.x;
  const dz: number = to.z - from.z;
  const horizontal: number = Math.hypot(dx, dz);
  // Square to the line horizontally (any sideways will do for a straight drop)
  const side_x: number = horizontal > 1e-6 ? -dz / horizontal : 1;
  const side_z: number = horizontal > 1e-6 ? dx / horizontal : 0;
  out.x = from.x + dx * s + side_x * sway * bow;
  out.y = from.y + (to.y - from.y) * s + lift * bow;
  out.z = from.z + dz * s + side_z * sway * bow;
  return out;
}

/**
 * A hovering bee's offset from the flower head, `u` (0..1) through the
 * hover and `seconds` on the clock: small circles and a bob that swell in
 * and fade out again, so it arrives at and leaves from the head itself.
 */
export function writeBeeHoverOffset(
  u: number,
  seconds: number,
  phase: number,
  out: IBeePoint,
): IBeePoint {
  const swell: number = Math.sin(Math.PI * clamp01(u));
  const angle: number = seconds * 2.5 + phase;
  out.x = Math.cos(angle) * BEE_HOVER_RADIUS * swell;
  out.y = Math.sin(seconds * 4.1 + phase * 1.3) * BEE_HOVER_BOB * swell;
  out.z = Math.sin(angle) * BEE_HOVER_RADIUS * swell;
  return out;
}

/**
 * A bee with no flowers in reach loops lazily round its hive instead:
 * `u` (0..1) through the outing, `seconds` into it. It spirals out to
 * `radius`, circles the way `direction` (±1) says, bobbing a little above
 * the hive's middle (never below it, so a hive on the ground keeps its bees
 * out of the dirt), and spirals back in — each outing starts and ends at
 * the hive. The offset is from the hive's centre.
 */
export function writeBeeOrbitOffset(
  u: number,
  seconds: number,
  radius: number,
  direction: number,
  phase: number,
  out: IBeePoint,
): IBeePoint {
  const reach: number =
    smooth(u / BEE_ORBIT_SPIRAL_SHARE) * smooth((1 - u) / BEE_ORBIT_SPIRAL_SHARE);
  const angle: number = phase + direction * seconds * BEE_ORBIT_ANGULAR_SPEED;
  const r: number = radius * reach * (1 + BEE_ORBIT_BREATHE * Math.sin(seconds * 0.9 + phase));
  out.x = Math.cos(angle) * r;
  out.y = (BEE_ORBIT_LIFT + BEE_ORBIT_BOB * Math.sin(seconds * 1.7 + phase)) * reach;
  out.z = Math.sin(angle) * r;
  return out;
}

/**
 * The buzz: a few fast, incommensurate sines added to a point, phased per
 * bee and scaled by `amount` (0..1) so it can fade out at the hive.
 */
export function addBeeWobble(
  seconds: number,
  phase: number,
  amount: number,
  out: IBeePoint,
): IBeePoint {
  const a: number = BEE_WOBBLE_AMPLITUDE * amount;
  out.x += a * Math.sin(seconds * 13.1 + phase);
  out.y += a * Math.sin(seconds * 17.3 + phase * 2.1);
  out.z += a * Math.sin(seconds * 11.7 + phase * 3.7);
  return out;
}
