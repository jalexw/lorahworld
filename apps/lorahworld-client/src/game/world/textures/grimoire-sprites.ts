// grimoire-sprites.ts
//
// The hotbar icons of the grimoires (see @lorahworld/common/Inventory's
// grimoire-item-types): one shared closed book with a clasp
// (`grimoire-sprites/grimoire-icon-parts.ts`), each book with its own
// emblem on the cover, its own wear and its own colours
// (`grimoire-sprites/grimoire-icon-recipes.ts`), rendered into
// public/items by `scripts/render-item-icons.ts`.

import {
  GRIMOIRE_ITEM_TYPE_IDS,
  type GrimoireItemTypeId,
} from "@lorahworld/common/Inventory";
import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite } from "./sprite-raster";
import composeGrimoireIcon from "./grimoire-sprites/compose-grimoire-icon";
import { GRIMOIRE_ICON_RECIPES } from "./grimoire-sprites/grimoire-icon-recipes";

export { GRIMOIRE_ICON_RECIPES } from "./grimoire-sprites/grimoire-icon-recipes";
export type { IGrimoireIconRecipe } from "./grimoire-sprites/grimoire-icon-recipes";
export {
  GRIMOIRE_BOOK,
  GRIMOIRE_EMBLEMS,
  GRIMOIRE_EMBLEM_LEFT,
  GRIMOIRE_EMBLEM_TOP,
  grimoireEmblems,
} from "./grimoire-sprites/grimoire-icon-parts";
export type { GrimoireEmblem } from "./grimoire-sprites/grimoire-icon-parts";
export { default as composeGrimoireIcon } from "./grimoire-sprites/compose-grimoire-icon";
export { default as renderGrimoireEmblem } from "./grimoire-sprites/render-grimoire-emblem";

export const GRIMOIRE_SPRITES: Record<GrimoireItemTypeId, () => IPixelImage> = Object.fromEntries(
  GRIMOIRE_ITEM_TYPE_IDS.map((id) => {
    const recipe = GRIMOIRE_ICON_RECIPES[id];
    return [id, (): IPixelImage => rasterizeSprite(composeGrimoireIcon(recipe), recipe.palette)];
  }),
) as Record<GrimoireItemTypeId, () => IPixelImage>;
