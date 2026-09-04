// apply-block-edit.ts
//
// Server-side resolution of placeBlock / breakBlock inputs. Like the combat
// actions, a malformed request throws (the socket layer already validated
// the wire schema), while an ineffective request — out of reach, cell
// occupied/empty, would crush a player — is simply ignored.

import type { PlaceBlockRequest } from "@/SocketEvents/PlaceBlockRequest";
import type { BreakBlockRequest } from "@/SocketEvents/BreakBlockRequest";
import type { TBlockEditLogEntry } from "@/Blocks/BlockEditLogEntry";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import type { IInventoryItem } from "@/Inventory/IInventoryItem";
import type { TDropRoll } from "@/Inventory/block-drops";
import type { ILorahworldServerGameState } from "../game-state-schema";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import type { ILogger } from "@/ILogger";
import {
  BLOCK_SIZE,
  PLAYER_BODY_HEIGHT,
  blockCellCenter,
  blockCellMinCorner,
  createWorldBlock,
  isBlockCellWithinInteractionReach,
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
import { getItemTypeDefinition } from "@/Inventory/item-type-registry";
import { removeFromInventorySlot } from "@/Inventory/inventory-slots";
import { rollBlockDrops } from "@/Inventory/block-drops";
import {
  BROKEN_BLOCK_DROP_POP_SPEED,
  BROKEN_BLOCK_DROP_SCATTER_SPEED,
} from "@/Inventory/DroppedItem";
import { spawnDroppedItem } from "./dropped-items";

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
  /**
   * Records the inventory side of an edit: the stack a placement consumed
   * from, and the drops a break scattered on the ground.
   */
  logInventory: (entry: TInventoryLogEntry) => void;
  /** Random source for drop tables; injectable so tests can pin the roll. */
  dropRoll?: TDropRoll;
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
  return isBlockCellWithinInteractionReach(movement.position, cell);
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
  // The block comes out of the player's pocket: the named hotbar slot must
  // hold an item that places this block type (the client says which slot
  // is equipped; the server never trusts that it holds what was claimed)
  const inventory = state.player_inventories[request.uid];
  const held: IInventoryItem | null | undefined =
    inventory?.slots[request.inventory_slot];
  if (!inventory || !held) {
    return;
  }
  const heldAction = getItemTypeDefinition(held.item_type_id).use_action;
  if (
    !heldAction ||
    heldAction.kind !== "place_block" ||
    heldAction.block_type !== request.block_type
  ) {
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
  // A portal placement carries the world it leads to (the socket layer has
  // already verified that world exists); other block types never do.
  const block = createWorldBlock(
    request.block_type,
    cell,
    request.portal_destination !== undefined
      ? { portal_destination: request.portal_destination }
      : undefined,
  );
  setWorldBlock(state.blocks, block, config.chunk_size);
  opts.log({ kind: "blockPlaced", block, by_uid: request.uid });
  // Placed: one block leaves the stack it came from
  inventory.slots = removeFromInventorySlot(
    inventory.slots,
    request.inventory_slot,
    1,
  ).slots;
  opts.logInventory({ kind: "inventoryUpdated", uid: request.uid });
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
  // Minecraft-style: the block's drops pop out of the cell it occupied and
  // scatter a little, so a burst of mining leaves a visible pile to walk over
  const roll: TDropRoll = opts.dropRoll ?? Math.random;
  const spawnPosition: [number, number, number] = [
    blockCellCenter(cell[0]),
    blockCellMinCorner(cell[1]) + BLOCK_SIZE * 0.5,
    blockCellCenter(cell[2]),
  ];
  for (const drop of rollBlockDrops(removed.block_type, roll)) {
    const scatterAngle: number = roll() * Math.PI * 2;
    spawnDroppedItem(
      {
        state,
        config,
        logger: opts.logger,
        livingPlayers: opts.livingPlayers,
        log: opts.logInventory,
      },
      {
        item_type_id: drop.item_type_id,
        quantity: drop.quantity,
        position: spawnPosition,
        velocity: [
          Math.cos(scatterAngle) * BROKEN_BLOCK_DROP_SCATTER_SPEED,
          BROKEN_BLOCK_DROP_POP_SPEED,
          Math.sin(scatterAngle) * BROKEN_BLOCK_DROP_SCATTER_SPEED,
        ],
        origin: "block",
      },
    );
  }
}
