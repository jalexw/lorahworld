// held-block-dimensions.ts
//
// How big a block item is drawn in the hand (`BlockItemModel`): a
// miniature of the block floating just above the fist — a little cube, a
// grass tuft — and the made things meant to be carried (a lantern, a flower
// pot) at a size a hand holds them, rather than shrunk like a whole block.
// Pure, so the held lantern's light can hang in its glass
// (`held-light/held-item-light-anchors.ts`).

import type { BlockShape } from "@lorahworld/common/Blocks";

/** Edge length of the miniature block carried in hand. */
export const HELD_BLOCK_SIZE = 0.28 as const satisfies number;
/** Gap between the fist and the miniature. */
export const HELD_BLOCK_LIFT = 0.04 as const satisfies number;
/** The scale a lantern or a flower pot is carried at: a hand lantern's size. */
export const HELD_ORNAMENT_SIZE = 0.5 as const satisfies number;

/** The scale a block of a shape is drawn at in the hand. */
export function heldBlockScale(shape: BlockShape): number {
  return shape === "lantern" || shape === "flower_pot" ? HELD_ORNAMENT_SIZE : HELD_BLOCK_SIZE;
}

/** How far above the grip the shape's own origin sits (a cube is centred on it, the rest stand on it). */
export function heldBlockLift(shape: BlockShape): number {
  return shape === "cube" ? heldBlockScale(shape) / 2 + HELD_BLOCK_LIFT : HELD_BLOCK_LIFT;
}
