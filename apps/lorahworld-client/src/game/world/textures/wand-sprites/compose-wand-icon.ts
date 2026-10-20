// wand-sprites/compose-wand-icon.ts — one wand's icon rows from its recipe.

import { markSpriteRows, overlaySpriteRows } from "../sprite-raster";
import { WAND_SHAFT, WAND_TIPS } from "./wand-icon-parts";
import type { IWandIconRecipe } from "./wand-icon-recipes";

/** The shared shaft, capped with the recipe's tip and marked with its accents. */
export default function composeWandIcon(recipe: IWandIconRecipe): string[] {
  const tipped: string[] = overlaySpriteRows(WAND_SHAFT, WAND_TIPS[recipe.tip]);
  return markSpriteRows(tipped, recipe.accents, "x");
}
