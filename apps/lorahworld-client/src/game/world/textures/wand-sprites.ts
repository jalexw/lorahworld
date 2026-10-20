// wand-sprites.ts
//
// The hotbar icons of the wands (see @lorahworld/common/Inventory's
// wand-item-types): one shared recipe — a short, thin shaft on the
// diagonal like the staves' icons, collar, grip and pommel
// (`wand-sprites/wand-icon-parts.ts`) — capped with each wand's own tip and
// accent marks and painted in its colours (`wand-sprites/wand-icon-recipes.ts`),
// rendered into public/items by `scripts/render-item-icons.ts`.

import { WAND_ITEM_TYPE_IDS, type WandItemTypeId } from "@lorahworld/common/Inventory";
import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite } from "./sprite-raster";
import composeWandIcon from "./wand-sprites/compose-wand-icon";
import { WAND_ICON_RECIPES } from "./wand-sprites/wand-icon-recipes";

export { WAND_ICON_RECIPES } from "./wand-sprites/wand-icon-recipes";
export type { IWandIconRecipe } from "./wand-sprites/wand-icon-recipes";
export { WAND_SHAFT, WAND_TIPS, wandTipShapes } from "./wand-sprites/wand-icon-parts";
export type { WandTipShape } from "./wand-sprites/wand-icon-parts";
export { default as composeWandIcon } from "./wand-sprites/compose-wand-icon";

export const WAND_SPRITES: Record<WandItemTypeId, () => IPixelImage> = Object.fromEntries(
  WAND_ITEM_TYPE_IDS.map((id) => {
    const recipe = WAND_ICON_RECIPES[id];
    return [id, (): IPixelImage => rasterizeSprite(composeWandIcon(recipe), recipe.palette)];
  }),
) as Record<WandItemTypeId, () => IPixelImage>;
