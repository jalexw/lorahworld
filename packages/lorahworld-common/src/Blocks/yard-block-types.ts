// yard-block-types.ts
//
// The yard blocks: what fills the ground between a village's houses. A
// clipped hedge to bound a garden with — the leaves of a tree grown dense
// enough to stop a body, though it breaks as quickly as they do —, a
// packing crate to stack behind a market stall, and a pile of split
// firewood to stand against a cottage wall. All three are solid cubes. The
// woodpile is orientable: its logs lie front to back, their round cut ends
// on the side it faces and the side behind, bark along the other two.
// Every one drops itself; their items live in
// `../Inventory/yard-item-types.ts` and their recipes in
// `../Crafting/recipes/yard-recipes.ts`.

import type { BlockType, IBlockTypeDefinition } from "./BlockType";
import { PLANKS_HARDNESS } from "./cottage-block-types";
import { LEAF_BLOCK_HARDNESS } from "./leaf-block-types";

export const YARD_BLOCK_TYPES = [
  "HEDGE",
  "CRATE",
  "WOODPILE",
] as const satisfies readonly BlockType[];

export type YardBlockType = (typeof YARD_BLOCK_TYPES)[number];

export function isYardBlockType(value: unknown): value is YardBlockType {
  return typeof value === "string" && (YARD_BLOCK_TYPES as readonly string[]).includes(value);
}

/** Split and stacked, the wood comes away quicker than a whole log is felled. */
export const WOODPILE_HARDNESS = 1.5 as const satisfies number;

export const YARD_BLOCK_TYPE_DEFINITIONS: Record<YardBlockType, IBlockTypeDefinition> = {
  HEDGE: {
    block_type: "HEDGE",
    display_name: "Hedge",
    description:
      "A garden hedge of small, dense leaves, clipped square. Unlike a tree's canopy nobody walks through it: plant a row to keep the sheep off the flower beds.",
    shape: "cube",
    solid: true,
    material: "foliage",
    hardness: LEAF_BLOCK_HARDNESS,
  },
  CRATE: {
    block_type: "CRATE",
    display_name: "Crate",
    description:
      "A packing crate of pale boards, framed, cross-braced and nailed shut. Stack them behind a market stall or on a quay — it is only for show, and holds nothing.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: PLANKS_HARDNESS,
  },
  WOODPILE: {
    block_type: "WOODPILE",
    display_name: "Woodpile",
    description:
      "Firewood split and stacked for the winter, the round cut ends turned towards whoever stacks it. Stand it against a cottage wall, under the eaves.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: WOODPILE_HARDNESS,
    orientable: true,
  },
};
