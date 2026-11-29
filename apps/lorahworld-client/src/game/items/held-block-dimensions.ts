// held-block-dimensions.ts
//
// How big a block item is drawn in the hand (`BlockItemModel`): a
// miniature of the block floating just above the fist — a little cube, a
// grass tuft — and the made things meant to be carried (a lantern, a flower
// pot) at a size a hand holds them, rather than shrunk like a whole block —
// and a bed a little smaller than a block, turned side-on to whoever holds
// it so it reads as a little bed (its blanket, pillow and headboard)
// instead of the back of its headboard. Pure, so the held lantern's light
// can hang in its glass (`held-light/held-item-light-anchors.ts`).

import type { BlockShape } from "@lorahworld/common/Blocks";

/** Edge length of the miniature block carried in hand. */
export const HELD_BLOCK_SIZE = 0.28 as const satisfies number;
/** Gap between the fist and the miniature. */
export const HELD_BLOCK_LIFT = 0.04 as const satisfies number;
/** The scale a lantern or a flower pot is carried at: a hand lantern's size. */
export const HELD_ORNAMENT_SIZE = 0.5 as const satisfies number;

/**
 * The scale a bed is carried at: a whole bed fills its cell, so at the
 * miniature's size it swamped the first-person view; a little smaller, it
 * reads as a toy-sized bed in the fist.
 */
export const HELD_BED_SIZE = 0.24 as const satisfies number;
/**
 * How far above the grip a bed in hand is carried: high enough that it
 * rests on the fist rather than sinking into it (its mattress is low, so
 * at the miniature's own lift the fist hid all but the headboard).
 */
export const HELD_BED_LIFT = 0.09 as const satisfies number;
/**
 * How far a bed in hand is turned about its upright: most of a quarter
 * turn, so its side — the red blanket, the pillow, the headboard at one end
 * — faces the camera three-quarters on, rather than its headboard's back
 * (the bed is authored foot to +z, and the first-person hand turns items to
 * face away from the camera).
 */
export const HELD_BED_YAW = -Math.PI / 2 - 0.4;

/** The scale a block of a shape is drawn at in the hand. */
export function heldBlockScale(shape: BlockShape): number {
  if (shape === "lantern" || shape === "flower_pot") {
    return HELD_ORNAMENT_SIZE;
  }
  return shape === "bed" ? HELD_BED_SIZE : HELD_BLOCK_SIZE;
}

/** How far a block of a shape is turned about its upright in the hand (only a bed is). */
export function heldBlockYaw(shape: BlockShape): number {
  return shape === "bed" ? HELD_BED_YAW : 0;
}

/** How far above the grip the shape's own origin sits (a cube is centred on it, the rest stand on it). */
export function heldBlockLift(shape: BlockShape): number {
  if (shape === "bed") {
    return HELD_BED_LIFT;
  }
  return shape === "cube" ? heldBlockScale(shape) / 2 + HELD_BLOCK_LIFT : HELD_BLOCK_LIFT;
}
