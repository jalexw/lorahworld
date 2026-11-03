// village-block-types.ts
//
// The village blocks: what a hamlet's houses are built and furnished with,
// beyond the cottage's planks and lanterns. Walls of soft whitewashed
// plaster, plaster panels framed in dark oak beams and kiln-red clay
// bricks; dark pine planks beside the oak, cherry and birch; a golden
// thatch for the roofs, as a cube and as a stair to slope a roof with, and
// an oak stair for the flight inside; a glass window to glaze the openings
// (solid as its whole cell, like a railing, so nobody climbs in through
// one); and the furniture — an oak table, an oak chair facing whoever set
// it down, and a barrel that holds a row of items like a small chest. The
// stairs walk like the stone ones (their tread and step, see
// `block-collision-shapes.ts`); the table and the chair are decorations
// bodies pass through, like the flower pot. Every one drops itself; their
// items live in `../Inventory/village-item-types.ts` and their recipes in
// `../Crafting/recipes/village-recipes.ts`.

import type { BlockType, IBlockTypeDefinition } from "./BlockType";
import { PLANKS_HARDNESS } from "./cottage-block-types";

export const VILLAGE_BLOCK_TYPES = [
  "PINE_PLANKS",
  "OAK_STAIRS",
  "THATCH",
  "THATCH_STAIRS",
  "CLAY_BRICKS",
  "PLASTER",
  "TIMBER_FRAME",
  "GLASS_WINDOW",
  "BARREL",
  "OAK_TABLE",
  "OAK_CHAIR",
] as const satisfies readonly BlockType[];

export type VillageBlockType = (typeof VILLAGE_BLOCK_TYPES)[number];

export function isVillageBlockType(value: unknown): value is VillageBlockType {
  return typeof value === "string" && (VILLAGE_BLOCK_TYPES as readonly string[]).includes(value);
}

/** Straw tied in bundles pulls apart nearly as quick as a hay bale. */
export const THATCH_HARDNESS = 0.6 as const satisfies number;

/** Fired clay is a little softer than quarried stone. */
export const CLAY_BRICKS_HARDNESS = 2.5 as const satisfies number;

/** Plaster is lime and sand over wattle: it knocks out quickly. */
export const PLASTER_HARDNESS = 1 as const satisfies number;

/** A glass window comes out of its frame in a moment. */
export const GLASS_WINDOW_HARDNESS = 0.5 as const satisfies number;

/** How many slots a barrel holds: one row the width of the hotbar. */
export const BARREL_CAPACITY = 10 as const satisfies number;

/** The table and the chair are light joinery. */
export const FURNITURE_HARDNESS = 0.8 as const satisfies number;

export const VILLAGE_BLOCK_TYPE_DEFINITIONS: Record<VillageBlockType, IBlockTypeDefinition> = {
  PINE_PLANKS: {
    block_type: "PINE_PLANKS",
    display_name: "Pine Planks",
    description:
      "Dark, resinous boards sawn from a pine log, smelling of the taiga. A snug lodge, a stout floor, a tavern's long wall.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: PLANKS_HARDNESS,
  },
  OAK_STAIRS: {
    block_type: "OAK_STAIRS",
    display_name: "Oak Stairs",
    description:
      "A flight of oak boards, a tread and a step to a block — climbed without a jump, up to a loft or an upper floor. Faces whoever sets it down.",
    shape: "stairs",
    solid: true,
    material: "wood",
    hardness: PLANKS_HARDNESS,
    orientable: true,
  },
  THATCH: {
    block_type: "THATCH",
    display_name: "Thatch",
    description:
      "Golden wheat straw combed and tied in thick bundles. Roofs a cottage the old way — warm in winter, cool in summer.",
    shape: "cube",
    solid: true,
    material: "foliage",
    hardness: THATCH_HARDNESS,
  },
  THATCH_STAIRS: {
    block_type: "THATCH_STAIRS",
    display_name: "Thatch Stairs",
    description:
      "Thatch laid in a step, for the slope of a roof: course them in from the eaves up to the ridge and a cottage wears a golden hat.",
    shape: "stairs",
    solid: true,
    material: "foliage",
    hardness: THATCH_HARDNESS,
    orientable: true,
  },
  CLAY_BRICKS: {
    block_type: "CLAY_BRICKS",
    display_name: "Clay Bricks",
    description:
      "Warm red bricks of clay fired over a campfire, laid in courses between pale mortar. A townhouse's walls, a bakery's chimney.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: CLAY_BRICKS_HARDNESS,
  },
  PLASTER: {
    block_type: "PLASTER",
    display_name: "Plaster",
    description:
      "Wattle daubed with clay and straw and washed creamy white. Bright walls for a cottage or a farmhouse.",
    shape: "cube",
    solid: true,
    material: "earth",
    hardness: PLASTER_HARDNESS,
  },
  TIMBER_FRAME: {
    block_type: "TIMBER_FRAME",
    display_name: "Timber Frame",
    description:
      "A panel of whitewashed plaster held in a frame of dark oak beams, braced corner to corner. Wall a house with them and it looks as old as the village.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: PLANKS_HARDNESS,
  },
  GLASS_WINDOW: {
    block_type: "GLASS_WINDOW",
    display_name: "Glass Window",
    description:
      "Four panes of clear glass in an oak frame, crossed by a mullion. Glaze a window with it and the light comes in while the rain stays out. Solid as its whole cell; faces whoever sets it down.",
    shape: "window",
    solid: true,
    material: "wood",
    hardness: GLASS_WINDOW_HARDNESS,
    orientable: true,
  },
  BARREL: {
    block_type: "BARREL",
    display_name: "Barrel",
    description:
      "An oak barrel bound with iron hoops, its lid pegged down. Right click to open it and store a row of things away — a tavern's cellar, a farmer's grain; break it and everything inside spills out.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: PLANKS_HARDNESS,
    container_capacity: BARREL_CAPACITY,
  },
  OAK_TABLE: {
    block_type: "OAK_TABLE",
    display_name: "Oak Table",
    description:
      "A sturdy oak table on four turned legs, its top worn smooth. Set a lantern or a pie on it, and pull up a chair.",
    shape: "table",
    solid: false,
    material: "wood",
    hardness: FURNITURE_HARDNESS,
  },
  OAK_CHAIR: {
    block_type: "OAK_CHAIR",
    display_name: "Oak Chair",
    description:
      "A ladder-backed oak chair with a woven seat. Faces whoever sets it down — tuck it in at a table, or turn it to the hearth.",
    shape: "chair",
    solid: false,
    material: "wood",
    hardness: FURNITURE_HARDNESS,
    orientable: true,
  },
};
