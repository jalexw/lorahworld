// apply-farming-actions.ts
//
// Server-side resolution of the farming inputs: tilling the ground with a
// hoe, sowing seeds on tilled soil, and harvesting a ripe crop or a full
// bee hive (see `@/Farming`). Like the block edits, a malformed request
// throws (the socket layer already validated the wire schema) while an
// ineffective one — out of reach, the wrong item, ground that cannot be
// tilled, a crop not yet ripe, tilling or sowing where the world's
// building is disabled — is simply ignored. Harvesting changes no block
// for good, so it works whatever the setting.

import type { TillSoilRequest } from "@/SocketEvents/TillSoilRequest";
import type { PlantSeedRequest } from "@/SocketEvents/PlantSeedRequest";
import type { HarvestBlockRequest } from "@/SocketEvents/HarvestBlockRequest";
import type { ItemUseAction } from "@/Inventory/ItemUseAction";
import type { TDropRoll } from "@/Inventory/block-drops";
import {
  createWorldBlock,
  type BlockCellPosition,
} from "@/Blocks/Block";
import {
  getWorldBlock,
  setWorldBlock,
  setWorldBlockGrowthStage,
} from "@/Blocks/WorldBlockData";
import { getItemTypeDefinition } from "@/Inventory/item-type-registry";
import { removeFromInventorySlot } from "@/Inventory/inventory-slots";
import { rollBlockDrops } from "@/Inventory/block-drops";
import {
  getFarmBlockDefinition,
  isFarmBlockHarvestable,
} from "@/Farming/farm-registry";
import {
  TILLED_SOIL_BLOCK_TYPE,
  canSowInCell,
  checkTillCell,
} from "@/Farming/tilling";
import { blockTypeLookupOf } from "@/Farming/farm-surroundings";
import {
  validateBlockEditActor,
  type IBlockEditSimulationOpts,
} from "./apply-block-edit";
import { isBuildingEnabled } from "./apply-set-building";
import { scatterDropsFromCell } from "./scatter-block-drops";
import { createTillingLookups } from "./farm-world-lookups";
import { payOutFarmHarvest } from "./harvest-farm-block";

function requestCell(position: readonly [number, number, number]): BlockCellPosition {
  return [position[0], position[1], position[2]];
}

/** The use action of the item in a player's inventory slot, if any. */
function heldUseAction(
  opts: IBlockEditSimulationOpts,
  uid: string,
  inventory_slot: number,
): ItemUseAction | undefined {
  const held = opts.state.player_inventories[uid]?.slots[inventory_slot];
  return held ? getItemTypeDefinition(held.item_type_id).use_action : undefined;
}

/**
 * Till a cell with the hoe in the named slot: it becomes tilled soil,
 * clearing (and dropping, as a break would) any grass tuft or flower that
 * stood in it. The hoe is not used up.
 */
export function resolveTillSoil(
  opts: IBlockEditSimulationOpts,
  request: TillSoilRequest,
): void {
  if (request.type !== "tillSoil") {
    throw new TypeError("Invalid request instance for tilling! type !== 'tillSoil'");
  }
  const { state, config } = opts;
  const cell = requestCell(request.position);
  if (!isBuildingEnabled(state) || !validateBlockEditActor(opts, request.uid, cell)) {
    return;
  }
  if (heldUseAction(opts, request.uid, request.inventory_slot)?.kind !== "till") {
    return;
  }
  const check = checkTillCell(cell, createTillingLookups(state, config.chunk_size));
  if (!check.ok) {
    return;
  }
  if (check.clears !== null) {
    const roll: TDropRoll = opts.dropRoll ?? Math.random;
    scatterDropsFromCell(opts, cell, rollBlockDrops(check.clears, roll));
  }
  const soil = createWorldBlock(TILLED_SOIL_BLOCK_TYPE, cell);
  setWorldBlock(state.blocks, soil, config.chunk_size);
  opts.log({ kind: "blockPlaced", block: soil, by_uid: request.uid });
}

/**
 * Sow one of the seeds in the named slot on the soil in a cell: the soil
 * becomes the seeds' crop at its first stage, and a seed leaves the stack.
 */
export function resolvePlantSeed(
  opts: IBlockEditSimulationOpts,
  request: PlantSeedRequest,
): void {
  if (request.type !== "plantSeed") {
    throw new TypeError("Invalid request instance for sowing! type !== 'plantSeed'");
  }
  const { state, config } = opts;
  const cell = requestCell(request.position);
  if (!isBuildingEnabled(state) || !validateBlockEditActor(opts, request.uid, cell)) {
    return;
  }
  const action = heldUseAction(opts, request.uid, request.inventory_slot);
  if (action?.kind !== "plant") {
    return;
  }
  const crop = getFarmBlockDefinition(action.block_type);
  if (
    !crop?.soil_block ||
    !canSowInCell(cell, crop.soil_block, blockTypeLookupOf(state.blocks.blocks))
  ) {
    return;
  }
  const inventory = state.player_inventories[request.uid];
  if (!inventory) {
    return;
  }
  const sown = createWorldBlock(crop.block_type, cell, { growth_stage: 0 });
  setWorldBlock(state.blocks, sown, config.chunk_size);
  opts.log({ kind: "blockPlaced", block: sown, by_uid: request.uid });
  inventory.slots = removeFromInventorySlot(inventory.slots, request.inventory_slot, 1).slots;
  opts.logInventory({ kind: "inventoryUpdated", uid: request.uid });
}

/**
 * Harvest a ripe crop or a full hive, whatever the player holds: the
 * harvest pops out of the cell (scaled by their botany skills, which earn
 * its experience) and the block starts over at its reset stage — a hive
 * emptied, a crop replanted from its seed.
 */
export function resolveHarvestBlock(
  opts: IBlockEditSimulationOpts,
  request: HarvestBlockRequest,
): void {
  if (request.type !== "harvestBlock") {
    throw new TypeError(
      "Invalid request instance for harvesting! type !== 'harvestBlock'",
    );
  }
  const { state } = opts;
  const cell = requestCell(request.position);
  if (!validateBlockEditActor(opts, request.uid, cell)) {
    return;
  }
  const block = getWorldBlock(state.blocks, cell);
  const definition = block ? getFarmBlockDefinition(block.block_type) : null;
  if (!block || !definition || !isFarmBlockHarvestable(block)) {
    return;
  }
  payOutFarmHarvest(opts, request.uid, cell, definition);
  const reset = setWorldBlockGrowthStage(
    state.blocks,
    cell,
    definition.harvest.resets_to_stage,
  );
  if (reset) {
    opts.log({ kind: "blockUpdated", block: reset, by_uid: request.uid });
  }
}
