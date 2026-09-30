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
    contrast: 0.28,
    flecks: [
      { chance: 0.08, color: look.shade },
      { chance: 0.06, color: look.light },
    ],
  };
}

export const LEAF_FACE_TEXTURE_RECIPES: Record<LeafBlockType, ISurfaceTextureRecipe> = {
  // The oak's leaves, as they have always been.
  LEAVES: leafRecipe({
    seed: 0x1eaf,
    base: [46, 139, 61],
    shade: [22, 84, 34],
    light: [96, 190, 92],
  }),
  // Pine needles: dark, blue-tinged green.
  PINE_LEAVES: leafRecipe({
    seed: 0x91ee,
    base: [38, 96, 62],
    shade: [18, 54, 36],
    light: [72, 138, 94],
  }),
  // Acacia: small olive leaves, sun-bleached.
  ACACIA_LEAVES: leafRecipe({
    seed: 0xaca1,
    base: [112, 142, 54],
    shade: [66, 90, 30],
    light: [166, 190, 92],
  }),
  // Jungle: lush, saturated, broad leaves.
  JUNGLE_LEAVES: leafRecipe({
    seed: 0x1a9f,
    base: [40, 150, 52],
    shade: [16, 88, 30],
    light: [110, 210, 96],
  }),
  // Cherry blossom: pink petals over a deeper rose.
  CHERRY_LEAVES: leafRecipe({
    seed: 0xc4e2,
    base: [236, 158, 190],
    shade: [196, 102, 146],
    light: [252, 214, 230],
  }),
  // Birch: small, bright yellow-green leaves.
  BIRCH_LEAVES: leafRecipe({
    seed: 0xb1c4,
    base: [104, 164, 58],
    shade: [58, 108, 30],
    light: [168, 206, 92],
  }),
  // Maple in autumn: scarlet over deep crimson, flaring orange at the tips.
  MAPLE_LEAVES: leafRecipe({
    seed: 0x3a9e,
    base: [206, 64, 36],
    shade: [132, 28, 22],
    light: [246, 150, 52],
  }),
  // Aspen in autumn: bright gold over amber, pale yellow where the sun hits.
  ASPEN_LEAVES: leafRecipe({
    seed: 0xa5e1,
    base: [232, 184, 42],
    shade: [170, 118, 20],
    light: [252, 228, 110],
  }),
};
