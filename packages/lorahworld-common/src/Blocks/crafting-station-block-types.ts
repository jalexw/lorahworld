// crafting-station-block-types.ts
//
// The crafting stations: blocks a player stands beside to make things
// that cannot be made by hand (see `@/Crafting` — a recipe names the
// station it needs, and the server checks one is within reach of the
// crafter). The workbench is where tools, chests and dressed stone are
// made; the alchemy table is where potions are brewed. Both are solid
// cubes, looking the same from every side (a worktop on top, a cabinet
// round the sides), so a row of them reads as a workshop counter. The
// campfire is a station too, but it is a structure block of its own
// (`BlockType.ts`).

import type { BlockType, IBlockTypeDefinition } from "./BlockType";

export const CRAFTING_STATION_BLOCK_TYPES = [
  "WORKBENCH",
  "ALCHEMY_TABLE",
] as const satisfies readonly BlockType[];

export type CraftingStationBlockType = (typeof CRAFTING_STATION_BLOCK_TYPES)[number];

/** Bare-hand seconds to break a station: a sturdy piece of joinery. */
export const CRAFTING_STATION_HARDNESS = 2 as const satisfies number;

export const CRAFTING_STATION_BLOCK_TYPE_DEFINITIONS: Record<
  CraftingStationBlockType,
  IBlockTypeDefinition
> = {
  WORKBENCH: {
    block_type: "WORKBENCH",
    display_name: "Workbench",
    description:
      "A stout oak workbench with a saw, a hammer and a mallet laid out on its scarred top. Right click it to craft tools, chests and dressed stone.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: CRAFTING_STATION_HARDNESS,
  },
  ALCHEMY_TABLE: {
    block_type: "ALCHEMY_TABLE",
    display_name: "Alchemy Table",
    description:
      "A dark-stained table crowded with flasks, a mortar and pestle and a bubbling alembic, its cabinet doors hiding jars of dried herbs. Right click it to brew potions.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: CRAFTING_STATION_HARDNESS,
  },
};
