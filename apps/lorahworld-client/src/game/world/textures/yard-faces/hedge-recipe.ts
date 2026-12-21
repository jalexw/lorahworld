// hedge-recipe.ts
//
// The clipped hedge's face, the same all round so a row of them runs on:
// small leaves packed close over the dark of the hedge's inside, a deeper
// and tidier green than any canopy, with the odd pale shoot the shears
// have missed.

import type { ISurfaceTextureRecipe } from "../pixel-textures";
import type { ISurfaceMotif } from "../pixel-textures/surface-motifs";

/** One small leaf: its lit half over its shaded one. */
const HEDGE_LEAF: readonly string[] = ["cc", "ca"];
/** The same leaf turned the other way. */
const HEDGE_LEAF_TURNED: readonly string[] = [".c", "ac"];
/** A young shoot, two bright leaves on a stalk. */
const HEDGE_SHOOT: readonly string[] = ["c.c", ".a."];

const HEDGE_MOTIFS: readonly ISurfaceMotif[] = [
  { shape: HEDGE_LEAF, color: [80, 142, 66], accent: [38, 86, 42], cell: 4, chance: 1 },
  { shape: HEDGE_LEAF_TURNED, color: [66, 126, 58], accent: [34, 78, 40], cell: 4, chance: 0.95 },
  { shape: HEDGE_LEAF, color: [92, 154, 72], accent: [42, 92, 44], cell: 4, chance: 0.5 },
  { shape: HEDGE_SHOOT, color: [142, 194, 96], accent: [84, 146, 66], cell: 8, chance: 0.65 },
];

export const HEDGE_RECIPE: ISurfaceTextureRecipe = {
  seed: 0x4ed6,
  base: [50, 104, 48],
  contrast: 0.12,
  flecks: [{ chance: 0.08, color: [30, 72, 38] }], // the gaps between the leaves
  motifs: HEDGE_MOTIFS,
  softness: 0.35,
};
