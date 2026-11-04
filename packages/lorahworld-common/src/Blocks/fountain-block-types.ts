// fountain-block-types.ts
//
// The water fountain: a village square's centrepiece, a garden's
// murmur. A round basin of dressed stone brimming with clear water, a
// fluted pedestal rising from it to a little bowl, and a spout on top that
// plays a jet up into the air to splash back down the bowl into the basin —
// the client throws the spray (`game/world/fountain-spray/`) and lets the
// water babble (the ambience's fountain bed) round every fountain near the
// viewer. Solid as its whole cell like a chest: nobody walks through it,
// and a player hops up onto its rim. Its water waters the crops beside it
// like still water does (see `@/Farming`). It drops itself; its item lives
// in `../Inventory/fountain-item-types.ts` and its recipe in
// `../Crafting/recipes/village-recipes.ts`. The map editor's village
// fountain stands one in the middle of a pool (see `@/Prefabs`).

import type { BlockType, IBlockTypeDefinition } from "./BlockType";
import { MASONRY_HARDNESS } from "./masonry-block-types";

export const FOUNTAIN_BLOCK_TYPES = ["FOUNTAIN"] as const satisfies readonly BlockType[];

export type FountainBlockType = (typeof FOUNTAIN_BLOCK_TYPES)[number];

export function isFountainBlockType(value: unknown): value is FountainBlockType {
  return typeof value === "string" && (FOUNTAIN_BLOCK_TYPES as readonly string[]).includes(value);
}

export const FOUNTAIN_BLOCK_TYPE_DEFINITIONS: Record<FountainBlockType, IBlockTypeDefinition> = {
  FOUNTAIN: {
    block_type: "FOUNTAIN",
    display_name: "Water Fountain",
    description:
      "A round stone basin brimming with clear water, a fluted pedestal and a little bowl rising from it, and a spout that plays a sparkling jet into the air to splash back down. The heart of a village square — it murmurs to itself day and night, and waters the crops beside it. Solid as its whole cell.",
    shape: "fountain",
    solid: true,
    material: "stone",
    hardness: MASONRY_HARDNESS,
  },
};
