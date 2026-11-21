// clothing-sprites.ts
//
// The hotbar icons of the wearable items (see @lorahworld/common/Equipment),
// hand-drawn as 16×16 palette sprites like the tools. The tintable cloth
// pieces are drawn in light greys so the inventory can multiply the item's
// dye over them (see `ItemSlotContents`); the leather tunic and the straw
// hat carry their own colours. The legwear beyond the cloth pants is drawn
// in legwear-sprites.ts, the knit cap, tunic, robe, boots and iron armour
// in outfit-sprites.ts, the dresses, skirts and blouses in dress-sprites.ts
// (the skirts in skirt-sprites.ts), and the headbands, bows, ribbon and
// crowns in hair-accessory-sprites.ts.

import type { ClothingItemTypeId } from "@lorahworld/common/Inventory";
import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite } from "./sprite-raster";
import { CLOTH_PALETTE } from "./cloth-palette";
import { LEGWEAR_SPRITES } from "./legwear-sprites";
import { OUTFIT_SPRITES } from "./outfit-sprites";
import { DRESS_SPRITES } from "./dress-sprites";
import { HAIR_ACCESSORY_SPRITES } from "./hair-accessory-sprites";

const CLOTH_SHIRT_SPRITE: readonly string[] = [
  "................",
  "................",
  "....ccc..ccc....",
  "..cccccddccccc..",
  ".cccccccccccccc.",
  ".ccdcccccccccdc.",
  ".ccdcccccccccdc.",
  "..dd.cccccccc.dd",
  ".....cccccccc...",
  ".....ccccdccc...",
  ".....ccccdccc...",
  ".....cccccccc...",
  ".....ccccdccc...",
  ".....kkkkkkkk...",
  "................",
  "................",
];

const CLOTH_PANTS_SPRITE: readonly string[] = [
  "................",
  "................",
  "....kkkkkkkk....",
  "....cccccccc....",
  "....cccccccc....",
  "....cccddccc....",
  "....cccddccc....",
  "....ccc..ccc....",
  "....ccc..ccc....",
  "....ccd..dcc....",
  "....ccd..dcc....",
  "....ccc..ccc....",
  "....ccc..ccc....",
  "....kkk..kkk....",
  "................",
  "................",
];

const CLOTH_SHOES_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "..ccc.....ccc...",
  "..cdc.....cdc...",
  "..ccc.....ccc...",
  "..cccc....cccc..",
  "..cccccc..cccccc",
  "..dcccccc.dccccc",
  "..kkkkkkk.kkkkkk",
  "................",
  "................",
  "................",
  "................",
];

const LEATHER_TUNIC_SPRITE: readonly string[] = [
  "................",
  "................",
  "....lll..lll....",
  "..lllllssllllll.",
  ".lllllllllllllll",
  ".lldlllllllllldl",
  "..dd.llllllll.dd",
  ".....lltllllt...",
  ".....llllllll...",
  ".....lltllllt...",
  ".....llllllll...",
  ".....lltllllt...",
  ".....llllllll...",
  ".....dddddddd...",
  "................",
  "................",
];

const STRAW_HAT_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "......ssss......",
  ".....ssssss.....",
  ".....ssssss.....",
  ".....ssssss.....",
  "....rrrrrrrr....",
  ".ssssssssssssss.",
  "sssssssssssssss.",
  ".dssssssssssssd.",
  "..dddddddddddd..",
  "................",
  "................",
  "................",
  "................",
];

const WIZARD_HAT_SPRITE: readonly string[] = [
  "................",
  "........c.......",
  ".......cc.......",
  ".......ccc......",
  "......cccc......",
  "......ccdcc.....",
  ".....cccccc.....",
  ".....ccccdcc....",
  "....cccccccc....",
  "....ccccccdcc...",
  "...kkkkkkkkkkk..",
  ".cccccccccccccc.",
  "cccccccccccccccc",
  ".dcccccccccccccd",
  "..dddddddddddd..",
  "................",
];

export function renderClothShirtSprite(): IPixelImage {
  return rasterizeSprite(CLOTH_SHIRT_SPRITE, CLOTH_PALETTE);
}

export function renderClothPantsSprite(): IPixelImage {
  return rasterizeSprite(CLOTH_PANTS_SPRITE, CLOTH_PALETTE);
}

export function renderClothShoesSprite(): IPixelImage {
  return rasterizeSprite(CLOTH_SHOES_SPRITE, CLOTH_PALETTE);
}

export function renderLeatherTunicSprite(): IPixelImage {
  return rasterizeSprite(LEATHER_TUNIC_SPRITE, {
    l: [128, 88, 46, 255], // tanned hide
    d: [92, 62, 32, 255], // shadow
    s: [168, 122, 70, 255], // the lighter collar
    t: [70, 48, 26, 255], // stitching
  });
}

export function renderStrawHatSprite(): IPixelImage {
  return rasterizeSprite(STRAW_HAT_SPRITE, {
    s: [222, 190, 100, 255], // straw
    d: [178, 146, 66, 255], // shaded weave
    r: [120, 40, 40, 255], // the ribbon
  });
}

export function renderWizardHatSprite(): IPixelImage {
  // Dyeable like the cloth: drawn in greys, the band a touch darker
  return rasterizeSprite(WIZARD_HAT_SPRITE, CLOTH_PALETTE);
}

/** Every clothing item's icon renderer, keyed by item type. */
export const CLOTHING_SPRITES: Record<ClothingItemTypeId, () => IPixelImage> = {
  cloth_shirt: renderClothShirtSprite,
  cloth_pants: renderClothPantsSprite,
  cloth_shoes: renderClothShoesSprite,
  leather_tunic: renderLeatherTunicSprite,
  straw_hat: renderStrawHatSprite,
  wizard_hat: renderWizardHatSprite,
  ...LEGWEAR_SPRITES,
  ...OUTFIT_SPRITES,
  ...DRESS_SPRITES,
  ...HAIR_ACCESSORY_SPRITES,
};
