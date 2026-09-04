// block-drops.ts
//
// What breaking a block leaves on the ground. Like the item registry this is
// data: each block type lists the item stacks it may drop, each with a
// chance, and the game state builder rolls them when a block breaks. Every
// block drops the item that places it back, so building material is never
// destroyed by mining it — and leaves sometimes shed a tree stick, which is
// how a player who spawned with empty pockets finds their first weapon.

import type { BlockType } from "@/Blocks/BlockType";
import type { ItemTypeId } from "./ItemTypeId";

export interface IBlockDropEntry {
  readonly item_type_id: ItemTypeId;
  /** Probability in (0, 1] that this entry drops when the block breaks. */
  readonly chance: number;
  /** How many items the drop holds (defaults to one). */
  readonly quantity?: number;
}

/** How often breaking leaves also drops a tree stick. */
export const LEAVES_STICK_DROP_CHANCE = 0.25 as const satisfies number;

export const BLOCK_DROP_TABLES: Record<BlockType, readonly IBlockDropEntry[]> = {
  DIRT: [{ item_type_id: "dirt_block", chance: 1 }],
  SAND: [{ item_type_id: "sand_block", chance: 1 }],
  STONE: [{ item_type_id: "stone_block", chance: 1 }],
  WOOD_LOG: [{ item_type_id: "wood_block", chance: 1 }],
  LEAVES: [
    { item_type_id: "leaves_block", chance: 1 },
    { item_type_id: "tree_stick", chance: LEAVES_STICK_DROP_CHANCE },
  ],
  PORTAL: [{ item_type_id: "portal_block", chance: 1 }],
  TALL_GRASS: [{ item_type_id: "tall_grass", chance: 1 }],
  FLOWER: [{ item_type_id: "flower", chance: 1 }],
  STONES: [{ item_type_id: "stones", chance: 1 }],
};

export interface IRolledBlockDrop {
  item_type_id: ItemTypeId;
  quantity: number;
}

/** Random source in [0, 1); injectable so tests can pin the roll. */
export type TDropRoll = () => number;

/**
 * Roll a block type's drop table into the item stacks it drops this time.
 * Entries with a chance of 1 always drop; the others drop when the roll
 * lands under their chance.
 */
export function rollBlockDrops(
  block_type: BlockType,
  roll: TDropRoll = Math.random,
): IRolledBlockDrop[] {
  const table: readonly IBlockDropEntry[] | undefined =
    BLOCK_DROP_TABLES[block_type];
  if (!table) {
    throw new Error(`No drop table for block type: ${block_type}`);
  }
  const drops: IRolledBlockDrop[] = [];
  for (const entry of table) {
    if (entry.chance >= 1 || roll() < entry.chance) {
      drops.push({
        item_type_id: entry.item_type_id,
        quantity: entry.quantity ?? 1,
      });
    }
  }
  return drops;
}

/** The items a block type can ever drop (for the wiki). */
export function listBlockDropItemTypes(block_type: BlockType): ItemTypeId[] {
  return BLOCK_DROP_TABLES[block_type].map((entry) => entry.item_type_id);
}
