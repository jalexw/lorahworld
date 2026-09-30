// leaf-block-types.ts
//
// The leaves: the canopy block of each tree kind — the oak's LEAVES, the
// birch's, the pine needles, acacia leaves, jungle leaves and cherry
// blossoms of the climate trees, and the autumn forests' scarlet maple and
// golden aspen leaves. Every one is a non-solid cube (bodies pass through a
// canopy, so players can walk beneath the trees) of foliage that breaks in
// a moment, differing only in the texture the client draws. Grouped here so
// the canopy set is one list to extend: add the id to LEAF_BLOCK_TYPES, its
// definition below, a recipe in the client's block-face-textures.ts and an
// item that places it.

import type { BlockType, IBlockTypeDefinition } from "./BlockType";

export const LEAF_BLOCK_TYPES = [
  "LEAVES",
  "PINE_LEAVES",
  "ACACIA_LEAVES",
  "JUNGLE_LEAVES",
  "CHERRY_LEAVES",
  "BIRCH_LEAVES",
  "MAPLE_LEAVES",
  "ASPEN_LEAVES",
] as const satisfies readonly BlockType[];

export type LeafBlockType = (typeof LEAF_BLOCK_TYPES)[number];

export function isLeafBlockType(
  block_type: BlockType,
): block_type is LeafBlockType {
  return (LEAF_BLOCK_TYPES as readonly BlockType[]).includes(block_type);
}

/** Seconds of bare-hand mining that breaks any leaf block. */
export const LEAF_BLOCK_HARDNESS = 0.35 as const satisfies number;

/** The shared bones of every canopy block; only the words differ. */
function leafDefinition(
  block_type: LeafBlockType,
  display_name: string,
  description: string,
): IBlockTypeDefinition {
  return {
    block_type,
    display_name,
    description,
    shape: "cube",
    solid: false,
    material: "foliage",
    hardness: LEAF_BLOCK_HARDNESS,
  };
}

export const LEAF_BLOCK_TYPE_DEFINITIONS: Record<
  LeafBlockType,
  IBlockTypeDefinition
> = {
  LEAVES: leafDefinition(
    "LEAVES",
    "Leaves",
    "A rustling clump of oak foliage. Too flimsy to stand on — bodies pass right through.",
  ),
  PINE_LEAVES: leafDefinition(
    "PINE_LEAVES",
    "Pine Needles",
    "A dense, dark-green bough of pine needles from the taiga. Walk straight through it.",
  ),
  ACACIA_LEAVES: leafDefinition(
    "ACACIA_LEAVES",
    "Acacia Leaves",
    "A flat spread of small olive leaves from a savanna acacia's crown. Bodies pass right through.",
  ),
  JUNGLE_LEAVES: leafDefinition(
    "JUNGLE_LEAVES",
    "Jungle Leaves",
    "A lush, broad-leaved clump from a jungle canopy, dripping with green. Walk straight through it.",
  ),
  CHERRY_LEAVES: leafDefinition(
    "CHERRY_LEAVES",
    "Cherry Blossoms",
    "A cloud of pink cherry blossom from the groves. Brushes past without slowing you down.",
  ),
  BIRCH_LEAVES: leafDefinition(
    "BIRCH_LEAVES",
    "Birch Leaves",
    "A shimmer of small, bright yellow-green birch leaves. Bodies pass right through.",
  ),
  MAPLE_LEAVES: leafDefinition(
    "MAPLE_LEAVES",
    "Maple Leaves",
    "A blaze of five-pointed maple leaves turned scarlet and orange by the autumn. Walk straight through it.",
  ),
  ASPEN_LEAVES: leafDefinition(
    "ASPEN_LEAVES",
    "Aspen Leaves",
    "A trembling crown of round aspen leaves gone gold in the autumn. Bodies pass right through.",
  ),
};
