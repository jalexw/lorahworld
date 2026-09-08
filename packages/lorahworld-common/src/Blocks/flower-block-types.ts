// flower-block-types.ts
//
// The flowers: every one a `cross`-shaped, non-solid, zero-hardness foliage
// decoration you walk through and brush aside, differing only in the sprite
// the client draws (see the client's `textures/flower-sprites.ts`, which
// keys its sprite registry by these ids). Grouped here so the flower bed is
// one list to extend: add the id to FLOWER_BLOCK_TYPES, its definition
// below, and a sprite on the client.

import type { BlockType, IBlockTypeDefinition } from "./BlockType";

export const FLOWER_BLOCK_TYPES = [
  "FLOWER",
  "ROSE",
  "TULIP",
  "SUNFLOWER",
  "DAISY",
  "BLUEBELL",
] as const satisfies readonly BlockType[];

export type FlowerBlockType = (typeof FLOWER_BLOCK_TYPES)[number];

export function isFlowerBlockType(
  block_type: BlockType,
): block_type is FlowerBlockType {
  return (FLOWER_BLOCK_TYPES as readonly BlockType[]).includes(block_type);
}

/** The shared bones of every flower; only the words differ. */
function flowerDefinition(
  block_type: FlowerBlockType,
  display_name: string,
  description: string,
): IBlockTypeDefinition {
  return {
    block_type,
    display_name,
    description,
    shape: "cross",
    solid: false,
    material: "foliage",
    hardness: 0,
  };
}

export const FLOWER_BLOCK_TYPE_DEFINITIONS: Record<
  FlowerBlockType,
  IBlockTypeDefinition
> = {
  FLOWER: flowerDefinition(
    "FLOWER",
    "Wildflower",
    "A wildflower nodding on its stem, in whichever colour the meadow felt like that day.",
  ),
  ROSE: flowerDefinition(
    "ROSE",
    "Rose",
    "A deep red rose on a thorny stem. Handsome in a garden bed, and no trouble to walk through.",
  ),
  TULIP: flowerDefinition(
    "TULIP",
    "Tulip",
    "A single cup-shaped bloom on a straight green stalk, in pink, orange or purple as the patch decides.",
  ),
  SUNFLOWER: flowerDefinition(
    "SUNFLOWER",
    "Sunflower",
    "A tall sunflower turning its broad golden face to the sky, seeds packed dark in the middle.",
  ),
  DAISY: flowerDefinition(
    "DAISY",
    "Daisies",
    "A little cluster of white daisies with yellow hearts, the flower of every lawn and meadow edge.",
  ),
  BLUEBELL: flowerDefinition(
    "BLUEBELL",
    "Bluebell",
    "An arching stem of drooping blue bells. Carpets the shady floor of forests in spring.",
  ),
};
