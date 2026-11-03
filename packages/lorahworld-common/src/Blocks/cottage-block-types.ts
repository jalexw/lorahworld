// cottage-block-types.ts
//
// The cottage blocks: what makes a house a home. Building stuff in soft
// colours — rosy cherry planks and creamy birch planks beside the oak, and
// a golden hay bale for the barn — and the furnishings: a bookshelf of
// bright spines, a woven rug for the floor, a terracotta flower pot for
// the windowsill and a lantern whose steady, warm glow lights a doorway
// through the night (the client hangs a light in every lantern near the
// viewer, like a campfire's — see `game/world/blocks/block-lights.ts`).
// The planks, the hay bale and the bookshelf are solid cubes; the rug lies
// flat like a carpet and the pot and the lantern are decorations you walk
// past, as non-solid as a flower. Every one drops itself; their items live
// in `../Inventory/cottage-item-types.ts` and their recipes in
// `../Crafting/recipes/decor-recipes.ts`.

import type { BlockType, IBlockTypeDefinition } from "./BlockType";

export const COTTAGE_BLOCK_TYPES = [
  "CHERRY_PLANKS",
  "BIRCH_PLANKS",
  "HAY_BALE",
  "BOOKSHELF",
  "WOVEN_RUG",
  "FLOWER_POT",
  "LANTERN",
] as const satisfies readonly BlockType[];

export type CottageBlockType = (typeof COTTAGE_BLOCK_TYPES)[number];

export function isCottageBlockType(value: unknown): value is CottageBlockType {
  return typeof value === "string" && (COTTAGE_BLOCK_TYPES as readonly string[]).includes(value);
}

/** Bare-hand seconds to break sawn boards (the oak planks' too). */
export const PLANKS_HARDNESS = 2 as const satisfies number;

/** A hay bale is only bundled straw: quick to pull apart. */
export const HAY_BALE_HARDNESS = 0.6 as const satisfies number;

/** A bookshelf is joinery, a little lighter than a workbench. */
export const BOOKSHELF_HARDNESS = 1.5 as const satisfies number;

/** The rug, the pot and the lantern come away in a moment. */
export const COTTAGE_DECORATION_HARDNESS = 0.3 as const satisfies number;

export const COTTAGE_BLOCK_TYPE_DEFINITIONS: Record<CottageBlockType, IBlockTypeDefinition> = {
  CHERRY_PLANKS: {
    block_type: "CHERRY_PLANKS",
    display_name: "Cherry Planks",
    description:
      "Rosy boards sawn from a cherry log, blushing pink along the grain. For a cottage as sweet as its garden.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: PLANKS_HARDNESS,
  },
  BIRCH_PLANKS: {
    block_type: "BIRCH_PLANKS",
    display_name: "Birch Planks",
    description:
      "Pale, creamy boards sawn from a birch log. Light and airy — a sunny kitchen floor, a bright attic.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: PLANKS_HARDNESS,
  },
  HAY_BALE: {
    block_type: "HAY_BALE",
    display_name: "Hay Bale",
    description:
      "Golden straw from the wheat harvest, bundled tight and bound with twine. Stack them in the barn, by the field, or anywhere a farm wants to look like a farm.",
    shape: "cube",
    solid: true,
    material: "foliage",
    hardness: HAY_BALE_HARDNESS,
  },
  BOOKSHELF: {
    block_type: "BOOKSHELF",
    display_name: "Bookshelf",
    description:
      "Oak shelves crammed with books in every colour, a candle and a little potted fern among them. A cottage is not a home until it has one.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: BOOKSHELF_HARDNESS,
  },
  WOVEN_RUG: {
    block_type: "WOVEN_RUG",
    display_name: "Woven Rug",
    description:
      "A soft rug woven from straw and dyed with flowers: rose and cream stripes inside a sage border. Lays flat on any floor.",
    shape: "carpet",
    solid: false,
    material: "foliage",
    hardness: COTTAGE_DECORATION_HARDNESS,
  },
  FLOWER_POT: {
    block_type: "FLOWER_POT",
    display_name: "Flower Pot",
    description:
      "A little terracotta pot of fired earth with a cheerful bloom in it. Set one on a windowsill, a step or a table.",
    shape: "flower_pot",
    solid: false,
    material: "earth",
    hardness: COTTAGE_DECORATION_HARDNESS,
  },
  LANTERN: {
    block_type: "LANTERN",
    display_name: "Lantern",
    description:
      "A torch set safe behind glass in a little iron frame. Its steady, golden glow lights a doorway or a garden path all night — and carried in the hand, it lights the way.",
    shape: "lantern",
    solid: false,
    material: "wood",
    hardness: COTTAGE_DECORATION_HARDNESS,
  },
};
