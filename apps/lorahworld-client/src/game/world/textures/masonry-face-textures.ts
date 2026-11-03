// masonry-face-textures.ts
//
// The dressed-stone blocks' pixel-art recipes (see the common package's
// masonry-block-types.ts), the same on every face: stone bricks — soft grey,
// square-cut blocks a shade apart, laid in staggered courses four pixels
// high and eight long with cream mortar between, the classic castle wall —
// and cobblestone — rounded fieldstones of several greys (one with a warm
// cast) packed in dark mortar. Both stay clear of natural STONE's look: its
// even grey crossed by dark cracks. The stairs and the battlement are built
// of stone bricks and draw with that texture (masonry-block-appearance.ts).
// Spread into BLOCK_FACE_TEXTURE_RECIPES by block-face-textures.ts.

import type { MasonryBlockType } from "@lorahworld/common/Blocks";
import type { ISurfaceTextureRecipe } from "./pixel-textures";

export const MASONRY_FACE_TEXTURE_RECIPES: Partial<
  Record<MasonryBlockType, ISurfaceTextureRecipe>
> = {
  STONE_BRICKS: {
    seed: 0xb41c,
    base: [146, 142, 146],
    contrast: 0.07,
    flecks: [
      { chance: 0.05, color: [170, 166, 168] }, // pale grains
      { chance: 0.04, color: [120, 116, 122] }, // pits in the dressed face
    ],
    bricks: { mortar: [200, 194, 184], course: 4, length: 8, shade: 0.08 },
  },
  COBBLESTONE: {
    seed: 0xc0b1,
    base: [142, 138, 138],
    contrast: 0.08,
    flecks: [
      { chance: 0.06, color: [172, 168, 166] },
      { chance: 0.05, color: [112, 108, 110] },
    ],
    fieldstones: {
      mortar: [76, 70, 74],
      cells: 3,
      tones: [
        [168, 164, 164],
        [146, 142, 142],
        [126, 122, 126],
        [158, 148, 138], // a warm, weathered one
      ],
      mortar_width: 1,
    },
  },
};
