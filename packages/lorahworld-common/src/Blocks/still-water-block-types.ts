// still-water-block-types.ts
//
// Still water as a block: what stands in a well's shaft, a trough, a
// garden pond — the water of the things people build, where the world's
// own water is its terrain's (the seas and lakes over the ground, see
// `@/Terrain`). For show only: it never flows or spreads, and bodies walk
// straight through it (no wading, no swimming — non-solid like the
// leaves). It has no item and drops nothing: water runs through the
// fingers. The map editor places it from its palette, and the prefabs
// fill their wells and troughs with it (see `@/Prefabs`).

import type { BlockType, IBlockTypeDefinition } from "./BlockType";

export const STILL_WATER_BLOCK_TYPES = ["STILL_WATER"] as const satisfies readonly BlockType[];

export type StillWaterBlockType = (typeof STILL_WATER_BLOCK_TYPES)[number];

export const STILL_WATER_BLOCK_TYPE_DEFINITIONS: Record<StillWaterBlockType, IBlockTypeDefinition> = {
  STILL_WATER: {
    block_type: "STILL_WATER",
    display_name: "Still Water",
    description:
      "Clear, still water: the bottom of a well, a trough for the animals, a pond in a garden. It never flows, and you walk straight through it — there is nothing to scoop up.",
    shape: "cube",
    solid: false,
    material: "earth",
    hardness: 0,
  },
};
