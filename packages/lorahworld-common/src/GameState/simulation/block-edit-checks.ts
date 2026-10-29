// block-edit-checks.ts
//
// The checks every block edit shares — who may edit a cell, whether a
// block there would be buried under the terrain, whether it would wedge a
// player inside it — split out of apply-block-edit.ts so the map editor's
// edits (map-editor/) make exactly the same ones.

import type { ILorahworldServerGameState } from "../game-state-schema";
import {
  blockCellCenter,
  isBlockCellWithinInteractionReach,
  isBlockYInWorldBounds,
  BLOCK_INTERACTION_REACH,
  type BlockCellPosition,
} from "@/Blocks/Block";
import { doesBlockCellOverlapPlayerBody } from "@/Blocks/block-body-overlap";
import { terrainSurfaceHeightAt } from "@/Terrain/TerrainGeometry";
import { isSurfaceTerrainDefinition } from "@/Terrain";
import isValidUuid from "@/isValidUuid";
import isPlayerAlive from "../isPlayerAlive";
import type { IBlockEditSimulationOpts } from "./apply-block-edit";

/**
 * The terrain surface height at the center of a cell's footprint, considering
 * only the loaded terrain (highest surface wins, like the ground sampler).
 * Used to refuse placing blocks that would be entirely buried underground.
 */
export function terrainHeightAtCellCenter(
  state: ILorahworldServerGameState,
  cell: BlockCellPosition,
): number {
  const x = blockCellCenter(cell[0]);
  const z = blockCellCenter(cell[2]);
  let highest: number | null = null;
  for (const terrain of Object.values(state.terrain.terrains)) {
    if (!isSurfaceTerrainDefinition(terrain)) {
      continue;
    }
    const height = terrainSurfaceHeightAt(terrain, x, z);
    if (height !== null && (highest === null || height > highest)) {
      highest = height;
    }
  }
  return highest ?? 0;
}

/**
 * Whether any living player's body overlaps a cell — placing a solid block
 * there would wedge them inside it, so such placements are refused.
 */
export function isAnyPlayerInsideCell(
  opts: Pick<IBlockEditSimulationOpts, "state" | "livingPlayers">,
  cell: BlockCellPosition,
): boolean {
  const { state } = opts;
  for (const uid of opts.livingPlayers) {
    const movement = state.player_positions[uid];
    if (
      movement &&
      doesBlockCellOverlapPlayerBody(
        movement.position,
        state.player_appearances[uid],
        cell,
      )
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Whether a player may edit a cell right now: alive, spawned, the cell in
 * the world's vertical bounds and within their reach (an arm's, or the
 * map editor's given). Throws for a malformed uid (the socket layer stamps
 * a valid one).
 */
export function validateBlockEditActor(
  opts: Pick<IBlockEditSimulationOpts, "state">,
  uid: string,
  cell: BlockCellPosition,
  reach: number = BLOCK_INTERACTION_REACH,
): boolean {
  const { state } = opts;
  if (!isValidUuid(uid)) {
    throw new TypeError("Invalid user ID for block edit!");
  }
  if (!isPlayerAlive(state, uid)) {
    return false;
  }
  const movement = state.player_positions[uid];
  if (!movement) {
    return false;
  }
  if (!isBlockYInWorldBounds(cell[1])) {
    return false;
  }
  return isBlockCellWithinInteractionReach(movement.position, cell, reach);
}
