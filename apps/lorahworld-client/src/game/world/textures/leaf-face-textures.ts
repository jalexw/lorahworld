// leaf-face-textures.ts
//
// Every tree kind's canopy: mottled foliage with dark gaps and sunlit
// flecks, one recipe per leaf block, so a taiga reads dark and needled, a
// cherry grove pink and an autumn forest scarlet and gold from a distance.
// Spread into BLOCK_FACE_TEXTURE_RECIPES by block-face-textures.ts.

import type { LeafBlockType } from "@lorahworld/common/Blocks";
import type { ISurfaceTextureRecipe, RGB } from "./pixel-textures";

export interface ILeafLook {
  readonly seed: number;
  /** The foliage colour, the shaded gaps between leaves, and the sunlit tips. */
  readonly base: RGB;
  readonly shade: RGB;
  readonly light: RGB;
}

/** A canopy block: mottled foliage with dark gaps and sunlit flecks. */
export function leafRecipe(look: ILeafLook): ISurfaceTextureRecipe {
  return {
    seed: look.seed,
    base: look.base,
    contrast: 0.2,
    flecks: [
      { chance: 0.08, color: look.shade },
      { chance: 0.06, color: look.light },
    ],
  };
}

export const LEAF_FACE_TEXTURE_RECIPES: Record<LeafBlockType, ISurfaceTextureRecipe> = {
  // The oak's leaves: a soft, warm green, a shade deeper than the meadow.
  LEAVES: leafRecipe({
    seed: 0x1eaf,
    base: [76, 150, 64],
    shade: [48, 112, 50],
    light: [130, 196, 96],
  }),
  // Pine needles: dark, blue-tinged green.
  PINE_LEAVES: leafRecipe({
    seed: 0x91ee,
    base: [54, 118, 78],
    shade: [32, 82, 58],
    light: [94, 158, 110],
  }),
  // Acacia: small olive leaves, sun-bleached.
  ACACIA_LEAVES: leafRecipe({
    seed: 0xaca1,
    base: [126, 158, 66],
    shade: [86, 114, 44],
    light: [178, 202, 108],
  }),
  // Jungle: lush, saturated, broad leaves.
  JUNGLE_LEAVES: leafRecipe({
    seed: 0x1a9f,
    base: [60, 160, 68],
    shade: [34, 110, 48],
    light: [128, 214, 110],
  }),
  // Cherry blossom: pink petals over a deeper rose.
  CHERRY_LEAVES: leafRecipe({
    seed: 0xc4e2,
    base: [246, 178, 206],
    shade: [216, 130, 168],
    light: [255, 226, 238],
  }),
  // Birch: small, bright yellow-green leaves.
  BIRCH_LEAVES: leafRecipe({
    seed: 0xb1c4,
    base: [124, 180, 72],
    shade: [84, 132, 50],
    light: [184, 218, 110],
  }),
  // Maple in autumn: scarlet over deep crimson, flaring orange at the tips.
  MAPLE_LEAVES: leafRecipe({
    seed: 0x3a9e,
    base: [218, 88, 54],
    shade: [160, 52, 38],
    light: [250, 168, 74],
  }),
  // Aspen in autumn: bright gold over amber, pale yellow where the sun hits.
  ASPEN_LEAVES: leafRecipe({
    seed: 0xa5e1,
    base: [240, 196, 66],
    shade: [192, 140, 42],
    light: [254, 234, 130],
  }),
};
