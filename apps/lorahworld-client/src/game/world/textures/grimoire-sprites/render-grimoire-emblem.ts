// grimoire-sprites/render-grimoire-emblem.ts — a grimoire's cover emblem
// alone, in the book's colours: the decal its held model wears.

import type { GrimoireItemTypeId } from "@lorahworld/common/Inventory";
import type { IPixelImage } from "../pixel-textures";
import { rasterizeSprite } from "../sprite-raster";
import { GRIMOIRE_EMBLEMS } from "./grimoire-icon-parts";
import { GRIMOIRE_ICON_RECIPES } from "./grimoire-icon-recipes";

/** The book's 7×7 emblem, transparent round it. */
export default function renderGrimoireEmblem(grimoire_id: GrimoireItemTypeId): IPixelImage {
  const { emblem, palette } = GRIMOIRE_ICON_RECIPES[grimoire_id];
  return rasterizeSprite(GRIMOIRE_EMBLEMS[emblem], palette);
}
