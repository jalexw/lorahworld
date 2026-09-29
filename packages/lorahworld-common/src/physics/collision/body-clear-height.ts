// body-clear-height.ts
//
// Where to stand a body that is being put somewhere (a spawn, a resumed
// position) rather than moved there: on its footing, or — when blocks fill
// that space — on top of them, climbing until it fits. Movement never
// carries a body into a block, but a spawn point can land inside a
// structure built over it.

import {
  MAX_BLOCK_Y,
  MIN_BLOCK_Y,
  blockCellMinCorner,
  parseBlockCellKey,
  type BlockCellKey,
} from "@/Blocks/Block";
import type { IWorldCollision } from "./WorldCollision";
import type { IPlayerCollisionBody } from "./PlayerCollisionBody";
import { bodySupportHeight, overlappedBlockCells } from "./body-contacts";

/** Every lift climbs at least one cell, so this bounds any stack. */
const MAX_LIFTS: number = MAX_BLOCK_Y - MIN_BLOCK_Y + 1;

/**
 * The lowest feet height at or above `feet_y` where the body stands at
 * (x, z) on its footing without overlapping a solid block.
 */
export function bodyClearHeight(
  collision: IWorldCollision,
  x: number,
  z: number,
  feet_y: number,
  body: IPlayerCollisionBody,
): number {
  let y: number = Math.max(
    feet_y,
    bodySupportHeight(collision, x, z, feet_y, body.radius),
  );
  for (let lift = 0; lift < MAX_LIFTS; lift++) {
    const overlapped = overlappedBlockCells(collision, x, z, y, body);
    if (overlapped.size === 0) {
      return y;
    }
    // Stand on the highest of the blocks in the way, then look again
    for (const key of overlapped) {
      const cell_y: number = parseBlockCellKey(key as BlockCellKey)[1];
      y = Math.max(y, blockCellMinCorner(cell_y + 1));
    }
  }
  return y;
}
