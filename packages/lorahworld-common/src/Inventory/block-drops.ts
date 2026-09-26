// block-drops.ts
//
// What breaking a block leaves on the ground. Like the item registry this is
// data: each block type lists the item stacks it may drop, each with a
// chance, and the game state builder rolls them when a block breaks. Every
// block drops a block item back, so building material is never destroyed by
// mining it — leaves (of every tree) sometimes shed a tree stick, which is how a player who
// spawned with empty pockets finds their first weapon, and a berry bush
// drops its berries (the first food) plus the bare bush, so the berries a
// world grew are finite rather than farmed by replanting.

import type { BlockType } from "@/Blocks/BlockType";
import type { LeafBlockType } from "@/Blocks/leaf-block-types";
import type { ItemTypeId } from "./ItemTypeId";

export interface IBlockDropEntry {
  readonly item_type_id: ItemTypeId;
  /** Probability in (0, 1] that this entry drops when the block breaks. */
  readonly chance: number;
  /**
   * How many items the drop holds: a fixed count, or an inclusive
   * `[min, max]` range rolled uniformly per break. Defaults to one.
   */
  readonly quantity?: number | readonly [min: number, max: number];
}

/** How often breaking leaves (of any tree) also drops a tree stick. */
export const LEAVES_STICK_DROP_CHANCE = 0.25 as const satisfies number;

/** A canopy block drops its own item and, sometimes, a stick. */
function leafDrops(item_type_id: ItemTypeId): readonly IBlockDropEntry[] {
  return [
    { item_type_id, chance: 1 },
    { item_type_id: "tree_stick", chance: LEAVES_STICK_DROP_CHANCE },
  ];
}

const LEAF_DROP_TABLES: Record<LeafBlockType, readonly IBlockDropEntry[]> = {
  LEAVES: leafDrops("leaves_block"),
  PINE_LEAVES: leafDrops("pine_leaves"),
  ACACIA_LEAVES: leafDrops("acacia_leaves"),
  JUNGLE_LEAVES: leafDrops("jungle_leaves"),
  CHERRY_LEAVES: leafDrops("cherry_leaves"),
  BIRCH_LEAVES: leafDrops("birch_leaves"),
};

/** How many berries a broken berry bush drops (inclusive range). */
export const BERRY_BUSH_BERRY_DROP_RANGE = [1, 4] as const satisfies readonly [
  number,
  number,
];

/**
 * Block types whose guaranteed block drop is a *different* block item than
 * the one that places them (everything else drops itself). A berry bush,
 * picked clean, leaves the bare bush behind.
 */
export const BLOCK_DROP_REPLACEMENTS: Partial<Record<BlockType, BlockType>> = {
  BERRY_BUSH: "BUSH",
};

export const BLOCK_DROP_TABLES: Record<BlockType, readonly IBlockDropEntry[]> = {
  DIRT: [{ item_type_id: "dirt_block", chance: 1 }],
  SAND: [{ item_type_id: "sand_block", chance: 1 }],
  STONE: [{ item_type_id: "stone_block", chance: 1 }],
  WOOD_LOG: [{ item_type_id: "wood_block", chance: 1 }],
  ...LEAF_DROP_TABLES,
  PORTAL: [{ item_type_id: "portal_block", chance: 1 }],
  TALL_GRASS: [{ item_type_id: "tall_grass", chance: 1 }],
  FLOWER: [{ item_type_id: "flower", chance: 1 }],
  ROSE: [{ item_type_id: "rose", chance: 1 }],
  TULIP: [{ item_type_id: "tulip", chance: 1 }],
  SUNFLOWER: [{ item_type_id: "sunflower", chance: 1 }],
  DAISY: [{ item_type_id: "daisy", chance: 1 }],
  BLUEBELL: [{ item_type_id: "bluebell", chance: 1 }],
  STONES: [{ item_type_id: "stones", chance: 1 }],
  BUSH: [{ item_type_id: "bush", chance: 1 }],
  BERRY_BUSH: [
    { item_type_id: "berries", chance: 1, quantity: BERRY_BUSH_BERRY_DROP_RANGE },
    { item_type_id: "bush", chance: 1 },
  ],
  SNOW: [{ item_type_id: "snow_block", chance: 1 }],
  ICE: [{ item_type_id: "ice_block", chance: 1 }],
  GRAVEL: [{ item_type_id: "gravel_block", chance: 1 }],
  CACTUS: [{ item_type_id: "cactus", chance: 1 }],
  DEAD_BUSH: [{ item_type_id: "dead_bush", chance: 1 }],
  PINE_LOG: [{ item_type_id: "pine_log", chance: 1 }],
  ACACIA_LOG: [{ item_type_id: "acacia_log", chance: 1 }],
  JUNGLE_LOG: [{ item_type_id: "jungle_log", chance: 1 }],
  CHERRY_LOG: [{ item_type_id: "cherry_log", chance: 1 }],
  DEAD_LOG: [{ item_type_id: "dead_log", chance: 1 }],
  CAMPFIRE: [{ item_type_id: "campfire", chance: 1 }],
  WIZARD_TOTEM: [{ item_type_id: "wizard_totem", chance: 1 }],
  BIRCH_LOG: [{ item_type_id: "birch_log", chance: 1 }],
  MOSSY_STONE: [{ item_type_id: "mossy_stone_block", chance: 1 }],
  SANDSTONE: [{ item_type_id: "sandstone_block", chance: 1 }],
  FERN: [{ item_type_id: "fern", chance: 1 }],
  MUSHROOM: [{ item_type_id: "mushroom", chance: 1 }],
};

export interface IRolledBlockDrop {
  item_type_id: ItemTypeId;
  quantity: number;
}

/** Random source in [0, 1); injectable so tests can pin the roll. */
export type TDropRoll = () => number;

/** The smallest and largest stack an entry can drop. */
export function blockDropQuantityRange(
  entry: IBlockDropEntry,
): [min: number, max: number] {
  const quantity = entry.quantity ?? 1;
  return typeof quantity === "number" ? [quantity, quantity] : [quantity[0], quantity[1]];
}

/**
 * Roll a block type's drop table into the item stacks it drops this time.
 * Entries with a chance of 1 always drop; the others drop when the roll
 * lands under their chance. A ranged quantity spends one more roll, spread
 * uniformly over the inclusive range.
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
      const [min, max] = blockDropQuantityRange(entry);
      const quantity: number =
        max > min ? min + Math.floor(roll() * (max - min + 1)) : min;
      drops.push({
        item_type_id: entry.item_type_id,
        quantity: Math.min(max, Math.max(min, quantity)),
      });
    }
  }
  return drops;
}

/** The items a block type can ever drop (for the wiki). */
export function listBlockDropItemTypes(block_type: BlockType): ItemTypeId[] {
  return BLOCK_DROP_TABLES[block_type].map((entry) => entry.item_type_id);
}
