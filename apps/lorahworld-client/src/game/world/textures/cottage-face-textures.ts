// cottage-face-textures.ts
//
// The cottage blocks' faces (see the common package's
// cottage-block-types.ts): rosy cherry planks and creamy birch planks —
// boards four pixels wide in staggered rows like the oak's — as plain
// recipes, and the painted ones, a recipe ground with a sprite over it
// (painted-block-face.ts): the hay bale's twine (cottage-faces/
// hay-bale-faces.ts), the bookshelf's books (bookshelf-faces.ts) and the
// woven rug's heart (woven-rug-faces.ts). The flower pot and the lantern
// are vertex-coloured shapes with no texture (cottage-block-appearance.ts).

import type { CottageBlockType } from "@lorahworld/common/Blocks";
import type { ISurfaceTextureRecipe } from "./pixel-textures";
import type { IPaintedBlockFace, PaintedBlockFace } from "./painted-block-face";
import { HAY_BALE_FACES } from "./cottage-faces/hay-bale-faces";
import { BOOKSHELF_FACES } from "./cottage-faces/bookshelf-faces";
import { WOVEN_RUG_FACES } from "./cottage-faces/woven-rug-faces";

/** The cottage cubes drawn from one plain recipe on every face. */
export const COTTAGE_FACE_TEXTURE_RECIPES: Partial<Record<CottageBlockType, ISurfaceTextureRecipe>> = {
  // Cherry planks: rosy boards, the grain blushing along them
  CHERRY_PLANKS: {
    seed: 0xc4e7,
    base: [240, 182, 176],
    contrast: 0.07,
    flecks: [
      { chance: 0.06, color: [250, 208, 202] }, // pale grain
      { chance: 0.05, color: [212, 150, 144] }, // dark grain
    ],
    bricks: { mortar: [186, 122, 118], course: 4, length: 16, shade: 0.07 },
  },
  // Birch planks: pale, creamy boards with a faint grain
  BIRCH_PLANKS: {
    seed: 0xb1c7,
    base: [236, 218, 178],
    contrast: 0.06,
    flecks: [
      { chance: 0.06, color: [248, 236, 206] },
      { chance: 0.05, color: [212, 190, 148] },
    ],
    bricks: { mortar: [180, 152, 110], course: 4, length: 16, shade: 0.06 },
  },
};

/** The painted cottage blocks' faces. */
export const COTTAGE_PAINTED_FACES: Partial<
  Record<CottageBlockType, Readonly<Record<PaintedBlockFace, IPaintedBlockFace>>>
> = {
  HAY_BALE: HAY_BALE_FACES,
  BOOKSHELF: BOOKSHELF_FACES,
  WOVEN_RUG: WOVEN_RUG_FACES,
};
