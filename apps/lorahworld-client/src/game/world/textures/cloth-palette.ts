// cloth-palette.ts
//
// The light greys every dyeable clothing icon is drawn in: the inventory
// multiplies the item's dye over them (see `ItemSlotContents`), so a dyed
// garment's icon takes its colour. Shared by the clothing and legwear
// sprites.

import type { SpritePalette } from "./sprite-raster";

export const CLOTH_PALETTE: SpritePalette = {
  c: [235, 235, 235, 255], // lit cloth
  d: [200, 200, 200, 255], // folds, shadow
  k: [150, 150, 150, 255], // seams, the darkest fold
};
