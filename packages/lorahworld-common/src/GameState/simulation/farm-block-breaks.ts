// farm-block-breaks.ts
//
// What breaking a block means for farming, on top of the block's own drop
// table (which a break has already rolled):
//
// - a ripe crop or a full hive also yields its harvest, scaled by the
//   breaker's botany skills (and earns them botany experience);
// - a crop leaves its soil behind, so a field is not re-tilled after every
//   harvest;
// - tilled soil, or a crop, left standing on nothing (the dirt block under
//   it was broken) is broken too, soil and all.

import {
  createWorldBlock,
  isWorldBlockFullyGrown,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import { removeWorldBlock, setWorldBlock } from "@/Blocks/WorldBlockData";
import { rollBlockDrops, type TDropRoll } from "@/Inventory/block-drops";
import { getFarmBlockDefinition } from "@/Farming/farm-registry";
import { isGroundedFarmBlockType } from "@/Farming/tilling";
import type { IBlockEditSimulationOpts } from "./apply-block-edit";
import { payOutFarmHarvest } from "./harvest-farm-block";
import { scatterDropsFromCell } from "./scatter-block-drops";

function cellOf(block: WorldBlockDefinition): BlockCellPosition {
  return [block.position[0], block.position[1], block.position[2]];
}

/** A ripe crop or full hive yields its harvest to whoever broke it. */
function payOutHarvestIfRipe(
  opts: IBlockEditSimulationOpts,
  uid: string,
  removed: WorldBlockDefinition,
): void {
  const definition = getFarmBlockDefinition(removed.block_type);
  if (definition && isWorldBlockFullyGrown(removed)) {
    payOutFarmHarvest(opts, uid, cellOf(removed), definition);
  }
}

/**
 * Break the tilled soil or crop resting on a cell whose block was just
 * broken: it goes entirely (a crop takes its soil with it), dropping what
 * it would have dropped.
 */
function breakUnsupportedFarmBlock(
  opts: IBlockEditSimulationOpts,
  uid: string,
  cell: BlockCellPosition,
): void {
  const removed = removeWorldBlock(opts.state.blocks, cell, opts.config.chunk_size);
  if (!removed) {
    return;
  }
  opts.log({ kind: "blockBroken", position: cell, by_uid: uid });
  const roll: TDropRoll = opts.dropRoll ?? Math.random;
  scatterDropsFromCell(opts, cell, rollBlockDrops(removed.block_type, roll));
  payOutHarvestIfRipe(opts, uid, removed);
}

/** The farming side of a break; `removed` is the block that was broken. */
export function applyFarmBlockBreak(
  opts: IBlockEditSimulationOpts,
  uid: string,
  removed: WorldBlockDefinition,
): void {
  const cell: BlockCellPosition = cellOf(removed);
  payOutHarvestIfRipe(opts, uid, removed);
  const soil_block = getFarmBlockDefinition(removed.block_type)?.soil_block;
  if (soil_block !== undefined) {
    // The crop goes; the soil it was sown on stays for the next sowing
    const soil = createWorldBlock(soil_block, cell);
    setWorldBlock(opts.state.blocks, soil, opts.config.chunk_size);
    opts.log({ kind: "blockPlaced", block: soil, by_uid: uid });
    return;
  }
  // A solid block may have been the ground under tilled soil or a crop
  if (!getBlockTypeDefinition(removed.block_type).solid) {
    return;
  }
  const above: BlockCellPosition = [cell[0], cell[1] + 1, cell[2]];
  const resting = opts.state.blocks.blocks[`${above[0]},${above[1]},${above[2]}`];
  if (resting && isGroundedFarmBlockType(resting.block_type)) {
    breakUnsupportedFarmBlock(opts, uid, above);
  }
}
