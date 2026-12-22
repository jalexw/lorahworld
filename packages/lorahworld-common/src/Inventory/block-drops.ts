// block-drops.ts
//
// What breaking a block leaves on the ground. Like the item registry this is
// data: each block type lists the item stacks it may drop, each with a
// chance, and the game state builder rolls them when a block breaks. Every
// block drops a block item back, so building material is never destroyed by
// mining it — leaves (of every tree) sometimes shed a tree stick, which is how a player who
// spawned with empty pockets finds their first weapon, and a berry bush
// drops its berries (the first food) plus the bare bush, so the berries a
// world grew are finite rather than farmed by replanting. Tall grass
// sometimes sheds wheat seeds — where farming starts — and the growing
// blocks (a crop, a bee hive) drop only themselves here: what a ripe crop or
// a full hive yields on top is the farming registry's harvest (`@/Farming`),
// which the break rolls with the breaker's botany skills.

import type { BlockType } from "@/Blocks/BlockType";
import type { LeafBlockType } from "@/Blocks/leaf-block-types";
import type { ItemTypeId } from "./ItemTypeId";
import {
  itemDropQuantityRange,
  rollItemDrops,
  type IItemDropEntry,
  type IRolledItemDrop,
  type TDropRoll,
} from "./item-drops";

export type { TDropRoll } from "./item-drops";

/** One entry of a block's drop table (see `item-drops.ts`). */
export type IBlockDropEntry = IItemDropEntry;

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
  MAPLE_LEAVES: leafDrops("maple_leaves"),
  ASPEN_LEAVES: leafDrops("aspen_leaves"),
};

/** How often breaking a tuft of tall grass also shakes loose wheat seeds. */
export const TALL_GRASS_SEED_DROP_CHANCE = 0.125 as const satisfies number;

/** How often pulling a bird's nest apart also leaves one of its twigs, a tree stick. */
export const BIRD_NEST_STICK_DROP_CHANCE = 0.5 as const satisfies number;

/**
 * Block types that leave nothing behind when broken: tilled soil is only
 * ground a hoe turned over, and breaking it just lets the ground grass
 * over again (dropping dirt would mint a block out of the terrain); still
 * water has nothing to carry away.
 */
export const BLOCK_TYPES_DROPPING_NOTHING = [
  "TILLED_SOIL",
  // Still water runs through the fingers (see still-water-block-types.ts)
  "STILL_WATER",
  // Unbreakable, so nothing could ever drop (see dungeon-block-types.ts)
  "DUNGEON_GATE",
  "DUNGEON_PORTAL",
] as const satisfies readonly BlockType[];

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
  GRASS_BLOCK: "DIRT",
};

export const BLOCK_DROP_TABLES: Record<BlockType, readonly IBlockDropEntry[]> = {
  DIRT: [{ item_type_id: "dirt_block", chance: 1 }],
  // The grass comes away: a sod of turf digs up as dirt
  GRASS_BLOCK: [{ item_type_id: "dirt_block", chance: 1 }],
  SAND: [{ item_type_id: "sand_block", chance: 1 }],
  STONE: [{ item_type_id: "stone_block", chance: 1 }],
  WOOD_LOG: [{ item_type_id: "wood_block", chance: 1 }],
  ...LEAF_DROP_TABLES,
  PORTAL: [{ item_type_id: "portal_block", chance: 1 }],
  TALL_GRASS: [
    { item_type_id: "tall_grass", chance: 1 },
    { item_type_id: "wheat_seeds", chance: TALL_GRASS_SEED_DROP_CHANCE },
  ],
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
  POPPY: [{ item_type_id: "poppy", chance: 1 }],
  LAVENDER: [{ item_type_id: "lavender", chance: 1 }],
  DANDELION: [{ item_type_id: "dandelion", chance: 1 }],
  CORNFLOWER: [{ item_type_id: "cornflower", chance: 1 }],
  ORCHID: [{ item_type_id: "orchid", chance: 1 }],
  LILY: [{ item_type_id: "lily", chance: 1 }],
  EDELWEISS: [{ item_type_id: "edelweiss", chance: 1 }],
  NIGHTSHADE: [{ item_type_id: "nightshade", chance: 1 }],
  MAPLE_LOG: [{ item_type_id: "maple_log", chance: 1 }],
  ASPEN_LOG: [{ item_type_id: "aspen_log", chance: 1 }],
  PUMPKIN: [{ item_type_id: "pumpkin", chance: 1 }],
  // A full hive also gives its honey, a ripe crop its harvest (@/Farming)
  BEE_HIVE: [{ item_type_id: "bee_hive", chance: 1 }],
  TILLED_SOIL: [],
  // The dungeons' blocks drop themselves wherever building lets them be
  // broken (never inside a dungeon, see apply-set-building.ts)
  DUNGEON_WALL: [{ item_type_id: "dungeon_wall", chance: 1 }],
  BARROW_WALL: [{ item_type_id: "barrow_stone", chance: 1 }],
  WEBBED_WALL: [{ item_type_id: "webbed_rock", chance: 1 }],
  FORGE_WALL: [{ item_type_id: "forge_basalt", chance: 1 }],
  CASTLE_WALL: [{ item_type_id: "demonstone", chance: 1 }],
  DRAWBRIDGE: [{ item_type_id: "drawbridge_planks", chance: 1 }],
  ROYAL_CARPET: [{ item_type_id: "royal_carpet", chance: 1 }],
  DEMON_BANNER: [{ item_type_id: "demon_banner", chance: 1 }],
  DEMON_THRONE: [{ item_type_id: "demon_throne", chance: 1 }],
  CASTLE_BATTLEMENT: [{ item_type_id: "demonstone_battlement", chance: 1 }],
  CASTLE_STAIRS: [{ item_type_id: "demonstone_stairs", chance: 1 }],
  DRAWBRIDGE_RAILING: [{ item_type_id: "drawbridge_railing", chance: 1 }],
  // Unbreakable, so nothing could ever drop (see dungeon-block-types.ts)
  DUNGEON_GATE: [],
  DUNGEON_PORTAL: [],
  WHEAT: [{ item_type_id: "wheat_seeds", chance: 1 }],
  STONE_BRICKS: [{ item_type_id: "stone_bricks", chance: 1 }],
  COBBLESTONE: [{ item_type_id: "cobblestone", chance: 1 }],
  STONE_STAIRS: [{ item_type_id: "stone_stairs", chance: 1 }],
  STONE_BATTLEMENT: [{ item_type_id: "stone_battlement", chance: 1 }],
  // What the chest held spills out besides (see apply-block-edit.ts)
  CHEST: [{ item_type_id: "chest", chance: 1 }],
  // The nest itself, and often one of the twigs it was woven from
  BIRD_NEST: [
    { item_type_id: "bird_nest", chance: 1 },
    { item_type_id: "tree_stick", chance: BIRD_NEST_STICK_DROP_CHANCE },
  ],
  // The crafting stations come back whole
  WORKBENCH: [{ item_type_id: "workbench", chance: 1 }],
  ALCHEMY_TABLE: [{ item_type_id: "alchemy_table", chance: 1 }],
  OAK_PLANKS: [{ item_type_id: "oak_planks", chance: 1 }],
  OAK_FENCE: [{ item_type_id: "oak_fence", chance: 1 }],
  STILL_WATER: [],
  // The cottage blocks come back whole (see cottage-block-types.ts)
  CHERRY_PLANKS: [{ item_type_id: "cherry_planks", chance: 1 }],
  BIRCH_PLANKS: [{ item_type_id: "birch_planks", chance: 1 }],
  HAY_BALE: [{ item_type_id: "hay_bale", chance: 1 }],
  BOOKSHELF: [{ item_type_id: "bookshelf", chance: 1 }],
  WOVEN_RUG: [{ item_type_id: "woven_rug", chance: 1 }],
  FLOWER_POT: [{ item_type_id: "flower_pot", chance: 1 }],
  LANTERN: [{ item_type_id: "lantern", chance: 1 }],
  // The village blocks come back whole too (see village-block-types.ts);
  // what a barrel held spills out besides, like a chest's
  PINE_PLANKS: [{ item_type_id: "pine_planks", chance: 1 }],
  OAK_STAIRS: [{ item_type_id: "oak_stairs", chance: 1 }],
  THATCH: [{ item_type_id: "thatch", chance: 1 }],
  THATCH_STAIRS: [{ item_type_id: "thatch_stairs", chance: 1 }],
  CLAY_BRICKS: [{ item_type_id: "clay_bricks", chance: 1 }],
  PLASTER: [{ item_type_id: "plaster", chance: 1 }],
  TIMBER_FRAME: [{ item_type_id: "timber_frame", chance: 1 }],
  GLASS_WINDOW: [{ item_type_id: "glass_window", chance: 1 }],
  BARREL: [{ item_type_id: "barrel", chance: 1 }],
  OAK_TABLE: [{ item_type_id: "oak_table", chance: 1 }],
  OAK_CHAIR: [{ item_type_id: "oak_chair", chance: 1 }],
  // The fountain comes away whole, its water running off
  FOUNTAIN: [{ item_type_id: "fountain", chance: 1 }],
  // The cottagecore decorations and the picket fence come back whole too;
  // what a picnic basket held tumbles out besides, like a chest's
  PANTRY_SHELF: [{ item_type_id: "pantry_shelf", chance: 1 }],
  CROCKERY_DRESSER: [{ item_type_id: "crockery_dresser", chance: 1 }],
  PATCHWORK_QUILT: [{ item_type_id: "patchwork_quilt", chance: 1 }],
  PICNIC_BLANKET: [{ item_type_id: "picnic_blanket", chance: 1 }],
  CANDLES: [{ item_type_id: "candles", chance: 1 }],
  PICNIC_BASKET: [{ item_type_id: "picnic_basket", chance: 1 }],
  TEA_TABLE: [{ item_type_id: "tea_table", chance: 1 }],
  ROSE_TRELLIS: [{ item_type_id: "rose_trellis", chance: 1 }],
  WHITE_PICKET_FENCE: [{ item_type_id: "white_picket_fence", chance: 1 }],
  // The castle blocks come away whole: quarry a ruin for a castle of your own
  MOSSY_STONE_BRICKS: [{ item_type_id: "mossy_stone_bricks", chance: 1 }],
  CRACKED_STONE_BRICKS: [{ item_type_id: "cracked_stone_bricks", chance: 1 }],
  CHISELED_STONE_BRICKS: [{ item_type_id: "chiseled_stone_bricks", chance: 1 }],
  ARROW_SLIT: [{ item_type_id: "arrow_slit", chance: 1 }],
  IRON_PORTCULLIS: [{ item_type_id: "iron_portcullis", chance: 1 }],
  HERALDIC_BANNER: [{ item_type_id: "heraldic_banner", chance: 1 }],
  SUIT_OF_ARMOR: [{ item_type_id: "suit_of_armor", chance: 1 }],
  WEAPON_RACK: [{ item_type_id: "weapon_rack", chance: 1 }],
  IVY: [{ item_type_id: "ivy", chance: 1 }],
  COBWEB: [{ item_type_id: "cobweb", chance: 1 }],
  // A bed comes away whole (and whoever slept in it wakes at the world's
  // spawn until they make another theirs)
  BED: [{ item_type_id: "bed", chance: 1 }],
  // The yard blocks come away whole: a hedge lifts with its roots (no
  // sticks, unlike a canopy's leaves)
  HEDGE: [{ item_type_id: "hedge", chance: 1 }],
  CRATE: [{ item_type_id: "crate", chance: 1 }],
  WOODPILE: [{ item_type_id: "woodpile", chance: 1 }],
};

export type IRolledBlockDrop = IRolledItemDrop;

/** The smallest and largest stack an entry can drop. */
export const blockDropQuantityRange = itemDropQuantityRange;

/**
 * Roll a block type's drop table into the item stacks it drops this time
 * (see `rollItemDrops`).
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
  return rollItemDrops(table, roll);
}

/** The items a block type can ever drop (for the wiki). */
export function listBlockDropItemTypes(block_type: BlockType): ItemTypeId[] {
  return BLOCK_DROP_TABLES[block_type].map((entry) => entry.item_type_id);
}
