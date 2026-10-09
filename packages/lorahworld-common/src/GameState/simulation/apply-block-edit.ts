// apply-block-edit.ts
//
// Server-side resolution of placeBlock / startBreakingBlock /
// stopBreakingBlock inputs, and the per-tick step that carries a break to
// completion. Like the combat
// actions, a malformed request throws (the socket layer already validated
// the wire schema), while an ineffective request — out of reach, cell
// occupied/empty, would crush a player, building disabled in the world —
// is simply ignored.

import type { PlaceBlockRequest } from "@/SocketEvents/PlaceBlockRequest";
import type { StartBreakingBlockRequest } from "@/SocketEvents/StartBreakingBlockRequest";
import type { StopBreakingBlockRequest } from "@/SocketEvents/StopBreakingBlockRequest";
import type { BlockBreakingState } from "@/Blocks/BlockBreaking";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { TBlockEditLogEntry } from "@/Blocks/BlockEditLogEntry";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import type { IInventoryItem } from "@/Inventory/IInventoryItem";
import type { TDropRoll } from "@/Inventory/block-drops";
import type { TCombatLogEntry } from "@/Combat/CombatLogEntry";
import type { ILorahworldServerGameState } from "../game-state-schema";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import type { ILogger } from "@/ILogger";
import {
  blockCellCenter,
  blockCellMinCorner,
  createWorldBlock,
  getWorldBlockContents,
  isBlockCellWithinInteractionReach,
  isBlockYInWorldBounds,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import {
  getWorldBlock,
  removeWorldBlock,
  setWorldBlock,
} from "@/Blocks/WorldBlockData";
import {
  getBlockTypeDefinition,
  isBlockTypeUnbreakable,
} from "@/Blocks/BlockType";
import { doesBlockCellOverlapPlayerBody } from "@/Blocks/block-body-overlap";
import { terrainSurfaceHeightAt } from "@/Terrain/TerrainGeometry";
import { isSurfaceTerrainDefinition } from "@/Terrain";
import isValidUuid from "@/isValidUuid";
import isPlayerAlive from "../isPlayerAlive";
import { getItemTypeDefinition } from "@/Inventory/item-type-registry";
import { removeFromInventorySlot } from "@/Inventory/inventory-slots";
import { rollBlockDrops } from "@/Inventory/block-drops";
import {
  getBlockBreakSeconds,
  getBlockBreakTicks,
} from "@/Inventory/block-breaking";
import { scatterDropsFromCell, type TScatteredDrop } from "./scatter-block-drops";
import { getInventoryItemAttributes } from "@/Inventory/item-attributes";
import { applyFarmBlockBreak } from "./farm-block-breaks";
import { isBuildingEnabled } from "./apply-set-building";

export { scatterDropsFromCell } from "./scatter-block-drops";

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
  /**
   * Records a combat-log happening — here only `skillsUpdated`, when a
   * harvest (breaking a ripe crop or a full hive, or a right-click
   * harvest) earns botany experience. Optional: without it the experience
   * is still granted, just not announced.
   */
  logCombat?: (entry: TCombatLogEntry) => void;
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
 * there would wedge them inside it, so such placements are refused.
 */
function isAnyPlayerInsideCell(
  opts: IBlockEditSimulationOpts,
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
 * the world's vertical bounds and within their reach. Throws for a
 * malformed uid (the socket layer stamps a valid one).
 */
export function validateBlockEditActor(
  opts: Pick<IBlockEditSimulationOpts, "state">,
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
  if (!isBuildingEnabled(state) || !validateBlockEditActor(opts, request.uid, cell)) {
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
  // already verified that world exists); other block types never do. An
  // orientable block faces the way the placer asked (towards them), and a
  // facing on any other block is ignored rather than refused.
  const block = createWorldBlock(request.block_type, cell, {
    ...(request.portal_destination !== undefined
      ? { portal_destination: request.portal_destination }
      : {}),
    ...(request.facing !== undefined && definition.orientable
      ? { facing: request.facing }
      : {}),
  });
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

/**
 * Remove the block in a cell and scatter its drops: the shared tail of a
 * completed break, whatever started it. A growing block (a crop, a hive)
 * also yields its harvest when ripe, a crop leaves its soil behind, and
 * tilled soil or a crop left standing on nothing is broken too (see
 * farm-block-breaks.ts). Returns false if the cell was empty.
 */
function breakBlockAt(
  opts: IBlockEditSimulationOpts,
  uid: string,
  cell: BlockCellPosition,
): boolean {
  const { state, config } = opts;
  const removed = removeWorldBlock(state.blocks, cell, config.chunk_size);
  if (!removed) {
    return false; // nothing there to break
  }
  opts.log({ kind: "blockBroken", position: cell, by_uid: uid });
  const roll: TDropRoll = opts.dropRoll ?? Math.random;
  scatterDropsFromCell(opts, cell, rollBlockDrops(removed.block_type, roll));
  // A chest spills everything it held
  scatterDropsFromCell(opts, cell, containerSpill(removed));
  applyFarmBlockBreak(opts, uid, removed);
  return true;
}

/** What a broken container (a chest) spills: every stack it held, as it was. */
function containerSpill(block: WorldBlockDefinition): TScatteredDrop[] {
  return (getWorldBlockContents(block) ?? []).flatMap((item): TScatteredDrop[] =>
    item
      ? [
          {
            item_type_id: item.item_type_id,
            quantity: item.quantity,
            attributes: getInventoryItemAttributes(item),
          },
        ]
      : [],
  );
}

/** The item type in a player's hotbar slot, or null for a bare hand. */
function heldItemTypeInSlot(
  state: ILorahworldServerGameState,
  uid: string,
  inventory_slot: number,
): ItemTypeId | null {
  return state.player_inventories[uid]?.slots[inventory_slot]?.item_type_id ?? null;
}

/**
 * Drop a player's in-progress break (if any), announcing it so other clients
 * clear the cracks they were drawing. Progress is forfeited.
 */
function abandonBlockBreaking(opts: IBlockEditSimulationOpts, uid: string): void {
  const breaking: BlockBreakingState | undefined = opts.state.block_breaking[uid];
  if (!breaking) {
    return;
  }
  delete opts.state.block_breaking[uid];
  opts.log({
    kind: "blockBreakingStopped",
    position: breaking.position,
    by_uid: uid,
  });
}

/**
 * Start breaking the block in a cell. A block with no hardness gives way at
 * once (this tick's blockBroken); anything sturdier becomes the player's
 * in-progress break, ticked forward by {@link advanceBlockBreaking} until it
 * has been mined for the block's break time with whatever is in the named
 * hotbar slot. A player breaks one block at a time: starting another
 * abandons the current one, as does an ineffective start (out of reach,
 * empty cell, an unbreakable block, building disabled). The optimistic client draws its
 * cracks from the same break time, so the server never needs to announce
 * progress, only the start.
 */
export function resolveStartBreakingBlock(
  opts: IBlockEditSimulationOpts,
  request: StartBreakingBlockRequest,
): void {
  const { state, config } = opts;
  if (request.type !== "startBreakingBlock") {
    throw new TypeError(
      "Invalid request instance for block breaking! type !== 'startBreakingBlock'",
    );
  }
  const cell: BlockCellPosition = [
    request.position[0],
    request.position[1],
    request.position[2],
  ];
  // Whatever was being broken before, this request supersedes it
  abandonBlockBreaking(opts, request.uid);
  if (!isBuildingEnabled(state) || !validateBlockEditActor(opts, request.uid, cell)) {
    return;
  }
  const block = getWorldBlock(state.blocks, cell);
  if (!block) {
    return; // nothing there to break
  }
  if (isBlockTypeUnbreakable(block.block_type)) {
    return; // a rift: nothing breaks it, whatever the world allows
  }
  const held: ItemTypeId | null = heldItemTypeInSlot(
    state,
    request.uid,
    request.inventory_slot,
  );
  const required_ticks: number = getBlockBreakTicks(
    block.block_type,
    held,
    config.tickrate,
  );
  if (required_ticks <= 0) {
    breakBlockAt(opts, request.uid, cell);
    return;
  }
  state.block_breaking[request.uid] = {
    position: cell,
    inventory_slot: request.inventory_slot,
    progress_ticks: 0,
  };
  opts.log({
    kind: "blockBreakingStarted",
    position: cell,
    by_uid: request.uid,
    duration_seconds: getBlockBreakSeconds(block.block_type, held),
  });
}

/** Give up on the current break (button released, crosshair moved off). */
export function resolveStopBreakingBlock(
  opts: IBlockEditSimulationOpts,
  request: StopBreakingBlockRequest,
): void {
  if (request.type !== "stopBreakingBlock") {
    throw new TypeError(
      "Invalid request instance for block breaking! type !== 'stopBreakingBlock'",
    );
  }
  if (!isValidUuid(request.uid)) {
    throw new TypeError("Invalid user ID for block edit!");
  }
  abandonBlockBreaking(opts, request.uid);
}

/**
 * One tick of mining for every player mid-break. The break is re-validated
 * every tick — the player must still be alive and within reach and the
 * block still there — and abandoned (announced as stopped) otherwise, so a
 * player cannot bank progress on a block they walked away from. The item in
 * the hotbar slot is re-read each tick, so swapping tools mid-break changes
 * the pace from then on, and switching the world's building off abandons
 * every break. Once the banked ticks reach the break time, the
 * block gives way like any other break: removed, drops scattered,
 * blockBroken logged.
 */
export function advanceBlockBreaking(opts: IBlockEditSimulationOpts): void {
  const { state, config } = opts;
  for (const [uid, breaking] of Object.entries(state.block_breaking)) {
    const cell: BlockCellPosition = [
      breaking.position[0],
      breaking.position[1],
      breaking.position[2],
    ];
    const block = getWorldBlock(state.blocks, cell);
    if (!block || !isBuildingEnabled(state) || !validateBlockEditActor(opts, uid, cell)) {
      abandonBlockBreaking(opts, uid);
      continue;
    }
    breaking.progress_ticks += 1;
    const required_ticks: number = getBlockBreakTicks(
      block.block_type,
      heldItemTypeInSlot(state, uid, breaking.inventory_slot),
      config.tickrate,
    );
    if (breaking.progress_ticks < required_ticks) {
      continue;
    }
    delete state.block_breaking[uid];
    breakBlockAt(opts, uid, cell);
  }
}
