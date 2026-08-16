"use client";

import {
  BLOCK_SIZE,
  PLAYER_BODY_HEIGHT,
  blockCellMinCorner,
  getBlockTypeDefinition,
  type BlockCellPosition,
  type BlockType,
} from "@lorahworld/common/Blocks";
import { getPlayerHitboxRadius } from "@lorahworld/common/Combat";
import { getCharacterHeightScale } from "@lorahworld/common/player";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";

export interface ILocalPlayerBodyForBlockChecks {
  position: readonly [number, number, number];
  appearance: PlayerAppearanceDefinition | undefined;
}

/**
 * Client-side mirror of the server's "no placing a solid block through a
 * player" rule, for the local player only. The optimistic placement skips
 * doomed requests instead of flashing a block inside the player's own body
 * and rolling it back when the server refuses. (Other players' bodies are
 * left to the server: their positions are extrapolated locally, so refusing
 * on them here would produce false negatives.)
 */
export function wouldSolidBlockOverlapLocalPlayer(
  body: ILocalPlayerBodyForBlockChecks,
  cell: BlockCellPosition,
  block_type: BlockType,
): boolean {
  if (!getBlockTypeDefinition(block_type).solid) {
    return false;
  }
  const cell_min_x = blockCellMinCorner(cell[0]);
  const cell_min_y = blockCellMinCorner(cell[1]);
  const cell_min_z = blockCellMinCorner(cell[2]);
  const hitboxRadius: number = getPlayerHitboxRadius(body.appearance);
  const bodyHeight: number =
    PLAYER_BODY_HEIGHT * getCharacterHeightScale(body.appearance);
  const [px, py, pz] = body.position;
  const overlaps_horizontally =
    px + hitboxRadius > cell_min_x &&
    px - hitboxRadius < cell_min_x + BLOCK_SIZE &&
    pz + hitboxRadius > cell_min_z &&
    pz - hitboxRadius < cell_min_z + BLOCK_SIZE;
  const overlaps_vertically =
    py < cell_min_y + BLOCK_SIZE && py + bodyHeight > cell_min_y;
  return overlaps_horizontally && overlaps_vertically;
}

export default wouldSolidBlockOverlapLocalPlayer;
