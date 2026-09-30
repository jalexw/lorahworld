// autumn-block-types.ts
//
// The blocks of the autumn forests (beside their canopies, the scarlet
// MAPLE_LEAVES and golden ASPEN_LEAVES, which live with the other leaves in
// leaf-block-types.ts): the maple's and the aspen's logs and the pumpkins
// ripening on the forest floor. Spread into BLOCK_TYPE_DEFINITIONS by
// BlockType.ts.

import type { BlockType, IBlockTypeDefinition } from "./BlockType";

export const AUTUMN_BLOCK_TYPES = [
  "MAPLE_LOG",
  "ASPEN_LOG",
  "PUMPKIN",
] as const satisfies readonly BlockType[];

export type AutumnBlockType = (typeof AUTUMN_BLOCK_TYPES)[number];

/**
 * A pumpkin is a plant, not a crate: tough-skinned enough to take a moment
 * to pull free by hand (an axe, quick on foliage, halves it), where the
 * other decorations brush aside at a touch.
 */
export const PUMPKIN_HARDNESS = 0.8 as const satisfies number;

export const AUTUMN_BLOCK_TYPE_DEFINITIONS: Record<
  AutumnBlockType,
  IBlockTypeDefinition
> = {
  MAPLE_LOG: {
    block_type: "MAPLE_LOG",
    display_name: "Maple Log",
    description:
      "A log of furrowed grey-brown maple bark from the autumn forests, warm honey-coloured wood showing at the cut ends.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: 3,
  },
  ASPEN_LOG: {
    block_type: "ASPEN_LOG",
    display_name: "Aspen Log",
    description:
      "A straight log of smooth, greenish-white aspen bark marked with dark knots like eyes, pale wood showing at the cut ends.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: 3,
  },
  // A decoration like the bushes: non-solid (every non-cubic shape is),
  // so it never stands in anyone's way on the forest floor.
  PUMPKIN: {
    block_type: "PUMPKIN",
    display_name: "Pumpkin",
    description:
      "A plump, ribbed orange pumpkin ripening on the floor of the autumn forests, its curling stem still attached. Low enough to wade through; pull it free to carry it home.",
    shape: "pumpkin",
    solid: false,
    material: "foliage",
    hardness: PUMPKIN_HARDNESS,
  },
};
