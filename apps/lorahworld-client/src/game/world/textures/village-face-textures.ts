// village-face-textures.ts
//
// The village blocks' faces (see the common package's
// village-block-types.ts). Plain recipes: dark pine planks — boards four
// pixels wide in staggered rows like the oak's —, golden thatch laid in
// overlapping courses of straw strands, kiln-red clay bricks in staggered
// courses between pale mortar, and creamy whitewashed plaster with the
// faintest hairline cracks. Painted ones (painted-block-face.ts): the
// timber frame's dark oak beams over plaster (village-faces/
// timber-frame-faces.ts) and the barrel's staves and iron hoops
// (barrel-faces.ts). The stairs are cut from the oak planks' and the
// thatch's textures (masonry-block-appearance.ts); the window, the table
// and the chair are vertex-coloured shapes (village-block-appearance.ts).

import type { VillageBlockType } from "@lorahworld/common/Blocks";
import type { ISurfaceTextureRecipe } from "./pixel-textures";
import type { IPaintedBlockFace, PaintedBlockFace } from "./painted-block-face";
import { TIMBER_FRAME_FACES } from "./village-faces/timber-frame-faces";
import { BARREL_FACES } from "./village-faces/barrel-faces";
import { PLASTER_RECIPE } from "./village-faces/plaster-recipe";

/** The village cubes drawn from one plain recipe on every face. */
export const VILLAGE_FACE_TEXTURE_RECIPES: Partial<Record<VillageBlockType, ISurfaceTextureRecipe>> = {
  // Pine planks: dark, warm boards, the resin streaking the grain
  PINE_PLANKS: {
    seed: 0x91e5,
    base: [160, 112, 76],
    contrast: 0.08,
    flecks: [
      { chance: 0.06, color: [184, 136, 96] }, // pale grain
      { chance: 0.05, color: [130, 88, 58] }, // dark grain
    ],
    bricks: { mortar: [102, 68, 46], course: 4, length: 16, shade: 0.07 },
  },
  // Thatch: straw strands running down the slope, laid in courses whose
  // lower edges overlap the course below
  THATCH: {
    seed: 0x7a7c,
    base: [224, 186, 98],
    contrast: 0.09,
    bark: { color: [190, 148, 70], period: 3 },
    strata: { color: [172, 132, 60], period: 4 },
    flecks: [
      { chance: 0.07, color: [246, 216, 136] }, // sunlit strands
      { chance: 0.04, color: [184, 140, 64] },
    ],
  },
  // Clay bricks: warm red bricks a shade apart, staggered in courses four
  // pixels high and eight long between cream mortar
  CLAY_BRICKS: {
    seed: 0xc1a7,
    base: [198, 106, 84],
    contrast: 0.07,
    flecks: [
      { chance: 0.05, color: [218, 132, 106] }, // a lighter fired face
      { chance: 0.04, color: [166, 84, 66] }, // a darker, harder one
    ],
    bricks: { mortar: [230, 218, 198], course: 4, length: 8, shade: 0.1 },
  },
  PLASTER: PLASTER_RECIPE,
};

/** The painted village blocks' faces. */
export const VILLAGE_PAINTED_FACES: Partial<
  Record<VillageBlockType, Readonly<Record<PaintedBlockFace, IPaintedBlockFace>>>
> = {
  TIMBER_FRAME: TIMBER_FRAME_FACES,
  BARREL: BARREL_FACES,
};
