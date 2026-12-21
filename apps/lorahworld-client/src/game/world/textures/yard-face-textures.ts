// yard-face-textures.ts
//
// The yard blocks' faces (see the common package's yard-block-types.ts):
// the hedge's one leafy recipe on every face (yard-faces/hedge-recipe.ts),
// and the painted crate (crate-faces.ts) and woodpile (woodpile-faces.ts).
// Their icons are faces too: the crate's braced side, the woodpile's cut
// ends.

import type { YardBlockType } from "@lorahworld/common/Blocks";
import type { ISurfaceTextureRecipe } from "./pixel-textures";
import type { PaintedBlockFaces } from "./painted-block-faces";
import { HEDGE_RECIPE } from "./yard-faces/hedge-recipe";
import { CRATE_FACES } from "./yard-faces/crate-faces";
import { WOODPILE_FACES } from "./yard-faces/woodpile-faces";

/** The yard cubes drawn from one plain recipe on every face. */
export const YARD_FACE_TEXTURE_RECIPES: Partial<Record<YardBlockType, ISurfaceTextureRecipe>> = {
  HEDGE: HEDGE_RECIPE,
};

/** The painted yard blocks' faces. */
export const YARD_PAINTED_FACES: Partial<Record<YardBlockType, PaintedBlockFaces>> = {
  CRATE: CRATE_FACES,
  WOODPILE: WOODPILE_FACES,
};
