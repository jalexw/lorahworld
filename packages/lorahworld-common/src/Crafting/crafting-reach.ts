// crafting-reach.ts
//
// Which stations a crafter can use: those with a block within
// CRAFTING_STATION_REACH of them — measured from their chest
// (`CRAFTING_REACH_ORIGIN_HEIGHT` above their feet) to the block's cell
// centre, so a bench at your knees and one at your shoulder both count,
// one across the room does not. The server checks it for every craft; the
// client's crafting dialog asks the same question of its loaded blocks.
// Pure, over a block lookup.

import {
  blockCellCenter,
  worldToBlockCellCoordinate,
  type BlockCellPosition,
} from "@/Blocks/Block";
import type { BlockType } from "@/Blocks/BlockType";
import { craftingStationIds, type CraftingStationId } from "./CraftingStationId";
import { findCraftingStationForBlockType } from "./crafting-stations";

/** How near a station's block a crafter must stand (world units). */
export const CRAFTING_STATION_REACH = 4 as const satisfies number;

/** How far above the feet the reach is measured from. */
export const CRAFTING_REACH_ORIGIN_HEIGHT = 1 as const satisfies number;

/** Whether a block cell is within crafting reach of feet at `position`. */
export function isCellWithinCraftingReach(
  position: readonly [number, number, number],
  cell: BlockCellPosition,
): boolean {
  return (
    Math.hypot(
      position[0] - blockCellCenter(cell[0]),
      position[1] + CRAFTING_REACH_ORIGIN_HEIGHT - blockCellCenter(cell[1]),
      position[2] - blockCellCenter(cell[2]),
    ) <= CRAFTING_STATION_REACH
  );
}

/** Looks up the block type in a cell, or undefined for an empty one. */
export type TCraftingBlockLookup = (cell: BlockCellPosition) => BlockType | undefined;

/**
 * The stations with a block within reach of feet at `position`, in
 * registry order.
 */
export function findCraftingStationsInReach(
  position: readonly [number, number, number],
  blockTypeAt: TCraftingBlockLookup,
): CraftingStationId[] {
  const found = new Set<CraftingStationId>();
  const origin_y: number = position[1] + CRAFTING_REACH_ORIGIN_HEIGHT;
  const min = (value: number): number =>
    worldToBlockCellCoordinate(value - CRAFTING_STATION_REACH);
  const max = (value: number): number =>
    worldToBlockCellCoordinate(value + CRAFTING_STATION_REACH);
  for (let x = min(position[0]); x <= max(position[0]); x++) {
    for (let y = min(origin_y); y <= max(origin_y); y++) {
      for (let z = min(position[2]); z <= max(position[2]); z++) {
        const block_type = blockTypeAt([x, y, z]);
        if (!block_type) {
          continue;
        }
        const station = findCraftingStationForBlockType(block_type);
        if (station && !found.has(station) && isCellWithinCraftingReach(position, [x, y, z])) {
          found.add(station);
        }
      }
    }
  }
  return craftingStationIds.filter((station_id) => found.has(station_id));
}
