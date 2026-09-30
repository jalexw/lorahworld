// scatter-block-drops.ts
//
// Popping item stacks out of a block cell — what a break, a harvest or a
// hoe clearing a grass tuft leaves on the ground.

import type { TDropRoll } from "@/Inventory/block-drops";
import type { IRolledItemDrop } from "@/Inventory/item-drops";
import type { BlockCellPosition } from "@/Blocks/Block";
import { BLOCK_SIZE, blockCellCenter, blockCellMinCorner } from "@/Blocks/Block";
import {
  BROKEN_BLOCK_DROP_POP_SPEED,
  BROKEN_BLOCK_DROP_SCATTER_SPEED,
} from "@/Inventory/DroppedItem";
import type { IBlockEditSimulationOpts } from "./apply-block-edit";
import { spawnDroppedItem } from "./dropped-items";

/**
 * Pop item stacks out of a cell, Minecraft-style: from the cell's centre
 * with a little scatter each, so a burst of mining (or a harvest) leaves a
 * visible pile to walk over.
 */
export function scatterDropsFromCell(
  opts: IBlockEditSimulationOpts,
  cell: BlockCellPosition,
  drops: readonly IRolledItemDrop[],
): void {
  const { state, config } = opts;
  const roll: TDropRoll = opts.dropRoll ?? Math.random;
  const spawnPosition: [number, number, number] = [
    blockCellCenter(cell[0]),
    blockCellMinCorner(cell[1]) + BLOCK_SIZE * 0.5,
    blockCellCenter(cell[2]),
  ];
  for (const drop of drops) {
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
