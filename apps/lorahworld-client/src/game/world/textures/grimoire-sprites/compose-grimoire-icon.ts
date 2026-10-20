// grimoire-sprites/compose-grimoire-icon.ts — one grimoire's icon rows
// from its recipe.

import { markSpriteRows, overlaySpriteRows } from "../sprite-raster";
import {
  GRIMOIRE_BOOK,
  GRIMOIRE_EMBLEM_LEFT,
  GRIMOIRE_EMBLEM_TOP,
  GRIMOIRE_EMBLEMS,
} from "./grimoire-icon-parts";
import type { IGrimoireIconRecipe } from "./grimoire-icon-recipes";

/** The shared book with the recipe's emblem on its cover and its marks on it. */
export default function composeGrimoireIcon(recipe: IGrimoireIconRecipe): string[] {
  const stamped: string[] = overlaySpriteRows(
    GRIMOIRE_BOOK,
    GRIMOIRE_EMBLEMS[recipe.emblem],
    GRIMOIRE_EMBLEM_TOP,
    GRIMOIRE_EMBLEM_LEFT,
  );
  return markSpriteRows(stamped, recipe.marks, "z");
}
