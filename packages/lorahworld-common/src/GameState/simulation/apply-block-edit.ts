// apply-block-edit.ts
//
// Server-side resolution of placeBlock / breakBlock inputs. Like the combat
// actions, a malformed request throws (the socket layer already validated
// the wire schema), while an ineffective request — out of reach, cell
// occupied/empty, would crush a player — is simply ignored.

import type { PlaceBlockRequest } from "@/SocketEvents/PlaceBlockRequest";
import type { BreakBlockRequest } from "@/SocketEvents/BreakBlockRequest";
import type { TBlockEditLogEntry } from "@/Blocks/BlockEditLogEntry";
import type { ILorahworldServerGameState } from "../game-state-schema";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import type { ILogger } from "@/ILogger";
import {
  BLOCK_INTERACTION_REACH,
  BLOCK_SIZE,
  PLAYER_BODY_HEIGHT,
  blockCellCenter,
  blockCellMinCorner,
  createWorldBlock,
  isBlockYInWorldBounds,
  type BlockCellPosition,
} from "@/Blocks/Block";
import {
  getWorldBlock,
  removeWorldBlock,
  setWorldBlock,
} from "@/Blocks/WorldBlockData";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import { getPlayerHitboxRadius } from "@/Combat/character-metrics";
import { getCharacterHeightScale } from "@/player/character-height";
import { terrainSurfaceHeightAt } from "@/Terrain/TerrainGeometry";
import { isSurfaceTerrainDefinition } from "@/Terrain";
import isValidUuid from "@/isValidUuid";
import isPlayerAlive from "../isPlayerAlive";

/** What the block edit resolvers operate on; mirrors ICombatSimulationOpts. */
export interface IBlockEditSimulationOpts {
  /** Mutated in place. */
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  logger: ILogger;
  /** Players alive at the start of this step, snapshotted by the caller. */
  livingPlayers: readonly string[];
  /** Records a block edit for this tick's broadcast + persistence. */
  log: (entry: TBlockEditLogEntry) => void;
}

function isCellWithinReach(
  player_position: readonly [number, number, number],
  cell: BlockCellPosition,
): boolean {
  const [px, py, pz] = player_position;
  const cx = blockCellCenter(cell[0]);
  const cy = blockCellCenter(cell[1]);
  const cz = blockCellCenter(cell[2]);
  return (
    Math.hypot(px - cx, py - cy, pz - cz) <= BLOCK_INTERACTION_REACH
  );
}

/**
 * The terrain surface height at the center of a cell's footprint, considering
 * only the loaded terrain (highest surface wins, like the ground sampler).
 * Used to refuse placing blocks that would be entirely buried underground.
 */
function terrainHeightAtCellCenter(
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
 * there would wedge them into the ground (the heightfield would pop them on
 * top of it), so such placements are refused.
 */
function isAnyPlayerInsideCell(
  opts: IBlockEditSimulationOpts,
  cell: BlockCellPosition,
): boolean {
  const { state } = opts;
  const cell_min_x = blockCellMinCorner(cell[0]);
  const cell_min_y = blockCellMinCorner(cell[1]);
  const cell_min_z = blockCellMinCorner(cell[2]);
  for (const uid of opts.livingPlayers) {
    const movement = state.player_positions[uid];
    if (!movement) {
      continue;
    }
    // Body extents scale with how tall this player's character is drawn
    const appearance = state.player_appearances[uid];
    const hitboxRadius: number = getPlayerHitboxRadius(appearance);
    const bodyHeight: number =
      PLAYER_BODY_HEIGHT * getCharacterHeightScale(appearance);
    const [px, py, pz] = movement.position;
    const overlaps_horizontally =
      px + hitboxRadius > cell_min_x &&
      px - hitboxRadius < cell_min_x + BLOCK_SIZE &&
      pz + hitboxRadius > cell_min_z &&
      pz - hitboxRadius < cell_min_z + BLOCK_SIZE;
    const overlaps_vertically =
      py < cell_min_y + BLOCK_SIZE && py + bodyHeight > cell_min_y;
    if (overlaps_horizontally && overlaps_vertically) {
      return true;
    }
  }
  return false;
}

function validateActor(
  opts: IBlockEditSimulationOpts,
  uid: string,
  cell: BlockCellPosition,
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
  return isCellWithinReach(movement.position, cell);
}

export function resolvePlaceBlock(
  opts: IBlockEditSimulationOpts,
  request: PlaceBlockRequest,
): void {
  const { state, config } = opts;
  if (request.type !== "placeBlock") {
    throw new TypeError(
      "Invalid request instance for block placement! type !== 'placeBlock'",
    );
  }
  const cell: BlockCellPosition = [
    request.position[0],
    request.position[1],
    request.position[2],
  ];
  if (!validateActor(opts, request.uid, cell)) {
    return;
  }
  if (getWorldBlock(state.blocks, cell)) {
    return; // cell already holds a block
  }
  // A block entirely beneath the terrain surface would be invisible and
  // pointless; refuse it (partially embedded blocks along slopes are fine).
  if (
    terrainHeightAtCellCenter(state, cell) >=
    blockCellMinCorner(cell[1] + 1) - 1e-6
  ) {
    return;
  }
  const definition = getBlockTypeDefinition(request.block_type);
  if (definition.solid && isAnyPlayerInsideCell(opts, cell)) {
    return;
  }
  const block = createWorldBlock(request.block_type, cell);
  setWorldBlock(state.blocks, block, config.chunk_size);
  opts.log({ kind: "blockPlaced", block, by_uid: request.uid });
}

export function resolveBreakBlock(
  opts: IBlockEditSimulationOpts,
  request: BreakBlockRequest,
): void {
  const { state, config } = opts;
  if (request.type !== "breakBlock") {
    throw new TypeError(
      "Invalid request instance for block breaking! type !== 'breakBlock'",
    );
  }
  const cell: BlockCellPosition = [
    request.position[0],
    request.position[1],
    request.position[2],
  ];
  if (!validateActor(opts, request.uid, cell)) {
    return;
  }
  const removed = removeWorldBlock(state.blocks, cell, config.chunk_size);
  if (!removed) {
    return; // nothing there to break
  }
  opts.log({ kind: "blockBroken", position: cell, by_uid: request.uid });
}
