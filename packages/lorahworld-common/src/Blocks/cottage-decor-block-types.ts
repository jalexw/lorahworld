// cottage-decor-block-types.ts
//
// The cottagecore decorations: what turns a cottage into a home someone
// loves. For the kitchen, a pantry shelf of jars of preserves under
// gingham lids and a dresser of rose-sprigged and blue-and-white crockery
// (both solid cubes, like the bookshelf). For the floor, a patchwork quilt
// and a red-and-white gingham picnic blanket (carpets, like the woven rug).
// And to set about the place: a cluster of beeswax candles that glows like
// a little lantern (the client lights the nearest — see the client's
// `block-lights.ts`), a lidded wicker picnic basket that holds a few things
// like a small barrel, a round tea table under a lace cloth set for tea,
// and a white-painted rose trellis to stand against a wall or over a path,
// turned to face whoever set it down. The decorations are non-solid and
// ground-hugging (`ground-cover.ts`), so one set down on smooth ground sits
// on it. Every one drops itself; their items live in
// `../Inventory/cottage-decor-item-types.ts` and their recipes in
// `../Crafting/recipes/cottage-decor-recipes.ts`. The white picket fence
// that goes with them is a fence (`fence-block-types.ts`).

import type { BlockType, IBlockTypeDefinition } from "./BlockType";
import { BOOKSHELF_HARDNESS, COTTAGE_DECORATION_HARDNESS } from "./cottage-block-types";
import { FURNITURE_HARDNESS } from "./village-block-types";

export const COTTAGE_DECOR_BLOCK_TYPES = [
  "PANTRY_SHELF",
  "CROCKERY_DRESSER",
  "PATCHWORK_QUILT",
  "PICNIC_BLANKET",
  "CANDLES",
  "PICNIC_BASKET",
  "TEA_TABLE",
  "ROSE_TRELLIS",
] as const satisfies readonly BlockType[];

export type CottageDecorBlockType = (typeof COTTAGE_DECOR_BLOCK_TYPES)[number];

export function isCottageDecorBlockType(value: unknown): value is CottageDecorBlockType {
  return typeof value === "string" && (COTTAGE_DECOR_BLOCK_TYPES as readonly string[]).includes(value);
}

/** How many slots a picnic basket holds: half a row — a picnic's worth. */
export const PICNIC_BASKET_CAPACITY = 5 as const satisfies number;

export const COTTAGE_DECOR_BLOCK_TYPE_DEFINITIONS: Record<CottageDecorBlockType, IBlockTypeDefinition> = {
  PANTRY_SHELF: {
    block_type: "PANTRY_SHELF",
    display_name: "Pantry Shelf",
    description:
      "Oak shelves lined with jars of preserves — strawberry jam, golden honey, pickled cucumbers and plum — their lids tied down with gingham. A cottage kitchen's pride.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: BOOKSHELF_HARDNESS,
  },
  CROCKERY_DRESSER: {
    block_type: "CROCKERY_DRESSER",
    display_name: "Crockery Dresser",
    description:
      "A sage-painted dresser with plates stood on edge along its shelves and teacups hung from hooks — blue-and-white and rose-sprigged, every one a little different.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: BOOKSHELF_HARDNESS,
  },
  PATCHWORK_QUILT: {
    block_type: "PATCHWORK_QUILT",
    display_name: "Patchwork Quilt",
    description:
      "Squares of rose, sage, butter and sky cotton stitched together with care, a heart in the middle. Spread it over a floor, a bed of hay or a sunny patch of meadow.",
    shape: "carpet",
    solid: false,
    material: "foliage",
    hardness: COTTAGE_DECORATION_HARDNESS,
  },
  PICNIC_BLANKET: {
    block_type: "PICNIC_BLANKET",
    display_name: "Picnic Blanket",
    description:
      "A red-and-white gingham blanket with a scalloped edge, for a picnic in the meadow — lay a few side by side for the whole village.",
    shape: "carpet",
    solid: false,
    material: "foliage",
    hardness: COTTAGE_DECORATION_HARDNESS,
  },
  CANDLES: {
    block_type: "CANDLES",
    display_name: "Candles",
    description:
      "Three beeswax candles of different heights on a little brass dish, their flames softly flickering. A warm, small light for a windowsill, a table or an altar.",
    shape: "candles",
    solid: false,
    material: "foliage",
    hardness: COTTAGE_DECORATION_HARDNESS,
  },
  PICNIC_BASKET: {
    block_type: "PICNIC_BASKET",
    display_name: "Picnic Basket",
    description:
      "A lidded wicker hamper with a gingham cloth peeking out from under the lid. Right click to open it and pack a few things away for a picnic; break it and everything inside tumbles out.",
    shape: "basket",
    solid: false,
    material: "foliage",
    hardness: COTTAGE_DECORATION_HARDNESS,
    container_capacity: PICNIC_BASKET_CAPACITY,
  },
  TEA_TABLE: {
    block_type: "TEA_TABLE",
    display_name: "Tea Table",
    description:
      "A little round table under a lace cloth, set for tea: a rose-sprigged teapot, two cups on their saucers and a plate of cakes. Pull up a chair.",
    shape: "tea_table",
    solid: false,
    material: "wood",
    hardness: FURNITURE_HARDNESS,
  },
  ROSE_TRELLIS: {
    block_type: "ROSE_TRELLIS",
    display_name: "Rose Trellis",
    description:
      "A white-painted lattice with a climbing rose scrambling up it, pink blooms among the leaves. Stand one against a cottage wall or a row of them along a garden path. Faces whoever sets it down.",
    shape: "trellis",
    solid: false,
    material: "wood",
    hardness: FURNITURE_HARDNESS,
    orientable: true,
  },
};
