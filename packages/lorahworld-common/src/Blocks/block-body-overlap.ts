// block-body-overlap.ts
//
// The "no placing a solid block through a player" rule, shared by the
// server (which refuses such placements) and the client (which skips them
// rather than flashing a block inside the local player). A block inside a
// body would leave it wedged in the block, so the space a body fills — its
// collision box from the feet to the top of the head — is off limits, and
// horizontally the rule keeps to the wider combat hitbox, so a player never
// builds into their own silhouette.

import type { TMeasuredAppearance } from "@/player/character-metrics";
import {
  getPlayerCollisionBody,
  getPlayerHitboxRadius,
} from "@/player/character-metrics";
import { BLOCK_SIZE, blockCellMinCorner, type BlockCellPosition } from "./Block";

/**
 * Whether a solid block in `cell` would overlap the body of a player whose
 * character looks like `appearance`, standing at `position`.
 */
export function doesBlockCellOverlapPlayerBody(
  position: readonly [number, number, number],
  appearance: TMeasuredAppearance,
  cell: BlockCellPosition,
): boolean {
  const body = getPlayerCollisionBody(appearance);
  const radius: number = Math.max(
    body.radius,
    getPlayerHitboxRadius(appearance),
  );
  const cell_min_x: number = blockCellMinCorner(cell[0]);
  const cell_min_y: number = blockCellMinCorner(cell[1]);
  const cell_min_z: number = blockCellMinCorner(cell[2]);
  const [px, py, pz] = position;
  const overlaps_horizontally: boolean =
    px + radius > cell_min_x &&
    px - radius < cell_min_x + BLOCK_SIZE &&
    pz + radius > cell_min_z &&
    pz - radius < cell_min_z + BLOCK_SIZE;
  const overlaps_vertically: boolean =
    py < cell_min_y + BLOCK_SIZE && py + body.height > cell_min_y;
  return overlaps_horizontally && overlaps_vertically;
}

export default doesBlockCellOverlapPlayerBody;
