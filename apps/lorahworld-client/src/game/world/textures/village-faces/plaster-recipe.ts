// plaster-recipe.ts
//
// Whitewashed daub: creamy, with the odd hairline crack and a little grit —
// the plaster block's face, and the panel the timber frame's beams hold.

import type { ISurfaceTextureRecipe } from "../pixel-textures";

export const PLASTER_RECIPE: ISurfaceTextureRecipe = {
  seed: 0x9a57,
  base: [244, 236, 218],
  contrast: 0.05,
  flecks: [
    { chance: 0.05, color: [252, 248, 238] }, // fresh lime
    { chance: 0.04, color: [226, 214, 192] }, // grit
  ],
  cracks: { color: [222, 210, 186], width: 0.025 },
};
