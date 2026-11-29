// block-item-wiki-stats.ts
//
// What the wiki says about a block item (`use_action: place_block`) and
// about blocks as a source of items: the block's shape, solidity, hardness
// and material, the tools that break it faster, the trees it is found in
// wild (a hive, a bird's nest), and which broken blocks drop an item.

import {
  BLOCK_INTERACTION_REACH,
  BLOCK_MATERIALS,
  BLOCK_TYPES,
  getBlockDisplayScale,
  getBlockTypeDefinition,
  type BlockMaterial,
  type BlockShape,
  type BlockType,
  type IBlockTypeDefinition,
} from "@lorahworld/common/Blocks";
import {
  BLOCK_DROP_TABLES,
  blockDropQuantityRange,
  getBlockBreakSeconds,
  listItemTypeDefinitions,
  type IBlockDropEntry,
  type ItemTypeDefinition,
  type ItemTypeId,
} from "@lorahworld/common/Inventory";
import type { WikiStat } from "./wiki-stat-list";
import { buildGrowingBlockWikiStats } from "./farming-item-wiki-stats";
import { buildWildInTreesWikiStats } from "./tree-dweller-wiki-stats";
import { buildNestRoostWikiStats } from "./nest-wiki-stats";
import { formatDistance, formatNumber, formatSeconds } from "./stat-formatting";
import { describeBedBlock } from "./shepherd-wiki-stats";

const BLOCK_SHAPE_LABELS: Record<BlockShape, string> = {
  cube: "Cube",
  cross: "Plant",
  rock_pile: "Rock pile",
  bush: "Bush",
  berry_bush: "Berry bush",
  campfire: "Campfire",
  pumpkin: "Pumpkin",
  tilled_soil: "Tilled soil",
  crop: "Crop",
  carpet: "Carpet",
  banner: "Banner",
  throne: "Throne",
  stairs: "Stairs",
  battlement: "Battlement",
  chest: "Chest",
  railing: "Railing",
  nest: "Nest",
  fence: "Fence",
  flower_pot: "Flower pot",
  lantern: "Lantern",
  window: "Window",
  table: "Table",
  chair: "Chair",
  fountain: "Fountain",
  candles: "Candles",
  basket: "Basket",
  tea_table: "Tea table",
  trellis: "Trellis",
  picket_fence: "Picket fence",
  portcullis: "Portcullis",
  wall_banner: "Wall banner",
  armor_stand: "Armour stand",
  weapon_rack: "Weapon rack",
  ivy: "Ivy",
  bed: "Bed",
};

const BLOCK_SHAPE_HINTS: Record<BlockShape, string> = {
  cube: "Fills its whole cell on the block grid",
  cross: "Crossed sprite planes standing on the cell floor, Minecraft-style",
  rock_pile: "A few small stones scattered on the cell floor",
  bush: "A rounded leafy shrub standing on the cell floor",
  berry_bush: "A rounded leafy shrub standing on the cell floor, studded with berries",
  campfire: "Crossed logs and flames inside a ring of stones on the cell floor",
  pumpkin: "A squat, ribbed pumpkin with a curling stem, sitting on the cell floor",
  tilled_soil: "A thin layer of furrowed earth lying on the cell floor",
  crop: "Furrowed earth on the cell floor with a crop's stalks rising from it, drawn by its growth stage",
  carpet: "A thin square of cloth lying flat on the cell floor",
  banner: "A cloth banner hanging from an iron standard on the cell floor, facing south",
  throne: "A high-backed, horned throne on the cell floor, facing south",
  stairs: "A half-height tread before a full-height step, the tread towards whoever placed it; solid as it looks, so a flight is walked up without jumping",
  battlement: "A half-height course of masonry with a merlon at each corner, so a row of them crenellates a wall top; solid as its whole cell",
  chest: "An iron-banded chest a little smaller than its cell, its latch towards whoever placed it; solid as its whole cell",
  railing: "A post with two rails through it, running across the way it faces, so a row of them rails a bridge's edge; solid as its whole cell",
  nest: "A shallow bowl of woven twigs sitting on the cell floor — on a bough, wherever it is found wild",
  fence: "A post in the middle of its cell whose rails run on to every fence or wall beside it, so a line of them joins up, corners and all; solid as its whole cell",
  flower_pot: "A little terracotta pot of soil with a bloom in it, sitting on the cell floor",
  lantern: "A small iron-framed lantern with a glowing glass, standing on the cell floor and lighting the dark round it",
  window: "An oak frame round four panes of glass, upright across the middle of its cell and facing whoever placed it; solid as its whole cell, so it glazes a wall's opening",
  table: "An oak top on four legs, standing on the cell floor",
  chair: "A ladder-backed chair on the cell floor, its seat towards whoever placed it",
  fountain: "A round stone basin of water filling its cell's floor, a pedestal and bowl rising from it and a spout playing a jet of spray; solid as its whole cell",
  candles: "Three candles on a little dish on the cell floor, their flames lighting the dark round them",
  basket: "A lidded wicker hamper on the cell floor",
  tea_table: "A little round table under a lace cloth, set for tea, standing on the cell floor",
  trellis: "A lattice upright across the middle of its cell with a climbing rose on the side facing whoever placed it",
  picket_fence: "A white pointed post whose rails and pickets run on to every fence or wall beside it, like the oak fence's; solid as its whole cell",
  portcullis: "A spiked grating of iron bars upright across the middle of its cell, running across whoever placed it; solid as its whole cell, but you see through it",
  wall_banner: "A banner hung from an iron rod flat against the back of its cell — on the wall it was set against — its face towards whoever placed it",
  armor_stand: "A suit of armour on a stand on the cell floor, drawn a knight's height, facing whoever placed it",
  weapon_rack: "An oak rack of weapons against the back of its cell, facing whoever placed it",
  ivy: "Climbing leaves lying flat against the back of its cell — on the wall it was set against — so a column of them runs up the wall",
  bed: "A snug oak bed on the cell floor, its headboard at the back and its foot towards whoever placed it",
};

export const BLOCK_MATERIAL_LABELS: Record<BlockMaterial, string> = {
  earth: "Earth",
  stone: "Stone",
  wood: "Wood",
  foliage: "Foliage",
};

/** "Instant" or the bare-hand break time, e.g. "3s". */
export function describeBlockHardness(block: IBlockTypeDefinition): string {
  return block.hardness <= 0 ? "Instant" : formatSeconds(block.hardness);
}

/**
 * The tools that break a block faster than a bare hand, fastest first:
 * "Stone Axe (4×, 0.75s)". Empty when only bare hands will do.
 */
export function listToolsForBlock(
  block: IBlockTypeDefinition,
): { item: ItemTypeDefinition; multiplier: number; seconds: number }[] {
  const tools: { item: ItemTypeDefinition; multiplier: number; seconds: number }[] = [];
  for (const item of listItemTypeDefinitions()) {
    const multiplier: number | undefined = item.mining_speed?.[block.material];
    if (multiplier !== undefined && multiplier !== 1) {
      tools.push({
        item,
        multiplier,
        seconds: getBlockBreakSeconds(block.block_type, item.item_type_id),
      });
    }
  }
  return tools.sort((a, b) => b.multiplier - a.multiplier);
}

/** "4× on Wood, 2× on Foliage": a tool's mining speeds, fastest first. */
export function describeMiningSpeed(
  mining_speed: NonNullable<ItemTypeDefinition["mining_speed"]>,
): string {
  return BLOCK_MATERIALS.filter((material) => mining_speed[material] !== undefined)
    .map((material) => ({ material, multiplier: mining_speed[material]! }))
    .sort((a, b) => b.multiplier - a.multiplier)
    .map(
      ({ material, multiplier }) =>
        `${formatNumber(multiplier)}× on ${BLOCK_MATERIAL_LABELS[material]}`,
    )
    .join(", ");
}

/** "Berry Bush (1–4)", "Leaves (25% chance)": one drop source for the wiki. */
export function describeBlockDropSource(
  block: IBlockTypeDefinition,
  entry: IBlockDropEntry,
): string {
  const [min, max] = blockDropQuantityRange(entry);
  const quantity: string =
    max > min ? ` (${min}–${max})` : min > 1 ? ` (×${min})` : "";
  const chance: string =
    entry.chance >= 1 ? "" : ` (${Math.round(entry.chance * 100)}% chance)`;
  return `${block.display_name}${quantity}${chance}`;
}

/** The blocks whose drop tables can leave this item on the ground. */
export function listBlocksDroppingItem(
  item_type_id: ItemTypeId,
): { block: IBlockTypeDefinition; entry: IBlockDropEntry }[] {
  const sources: { block: IBlockTypeDefinition; entry: IBlockDropEntry }[] = [];
  for (const block_type of BLOCK_TYPES) {
    for (const entry of BLOCK_DROP_TABLES[block_type]) {
      if (entry.item_type_id === item_type_id) {
        sources.push({ block: getBlockTypeDefinition(block_type), entry });
      }
    }
  }
  return sources;
}

/** What placing a block item puts down, and how that block stands and breaks. */
export function buildPlaceBlockWikiStats(block_type: BlockType): WikiStat[] {
  const block: IBlockTypeDefinition = getBlockTypeDefinition(block_type);
  const tools = block.hardness > 0 ? listToolsForBlock(block) : [];
  const scale: number = getBlockDisplayScale(block_type);
  return [
    {
      label: "Places",
      value: block.display_name,
      hint: "Right click places onto the block grid; left click breaks the aimed-at block",
    },
    { label: "Reach", value: formatDistance(BLOCK_INTERACTION_REACH) },
    {
      label: "Shape",
      value: BLOCK_SHAPE_LABELS[block.shape],
      hint: BLOCK_SHAPE_HINTS[block.shape],
    },
    ...buildGrowingBlockWikiStats(block_type),
    ...buildWildInTreesWikiStats(block_type),
    ...buildNestRoostWikiStats(block_type),
    ...describeBedBlock(block_type),
    ...(scale !== 1
      ? [
          {
            label: "Display size",
            value: `${formatNumber(scale)}×`,
            hint: "Drawn this much larger than its shape's authored size; it still occupies one cell",
          },
        ]
      : []),
    {
      label: "Solid",
      value: block.solid ? "Yes" : "No",
      hint: block.solid
        ? "Stand on it; walk into it and it blocks you"
        : "Bodies pass straight through it",
    },
    {
      label: "Hardness",
      value: describeBlockHardness(block),
      hint:
        block.hardness <= 0
          ? "Breaks the moment you strike it"
          : "How long holding left click on it with bare hands takes to break it",
    },
    {
      label: "Material",
      value: BLOCK_MATERIAL_LABELS[block.material],
      hint: "Tools with a mining speed for this material break it faster",
    },
    ...(tools.length > 0
      ? [
          {
            label: "Best tools",
            value: tools
              .map(
                ({ item, multiplier, seconds }) =>
                  `${item.display_name} (${formatNumber(multiplier)}×, ${formatSeconds(seconds)})`,
              )
              .join(", "),
          },
        ]
      : []),
  ];
}
