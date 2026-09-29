"use client";

import {
  doesBlockCellOverlapPlayerBody,
  getBlockTypeDefinition,
  type BlockCellPosition,
  type BlockType,
} from "@lorahworld/common/Blocks";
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
  return doesBlockCellOverlapPlayerBody(body.position, body.appearance, cell);
}

export default wouldSolidBlockOverlapLocalPlayer;
