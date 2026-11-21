// dress-sprites.ts
//
// The hotbar icons of the dresses and blouses (see @lorahworld/common's
// dress-item-types.ts) — and, with the skirts' (`skirt-sprites.ts`), every
// dress-item icon. The dyeable pieces are light greys for the dye to
// multiply over (see `ItemSlotContents`); the printed ones are drawn in
// their own prints (`printed-sprite.ts`), their sashes in the sash's colour.

import type { DressItemTypeId } from "@lorahworld/common/Inventory";
import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";
import { CLOTH_PALETTE } from "./cloth-palette";
import { rasterizePrintedItemSprite as printed } from "./printed-sprite";
import { SKIRT_SPRITES } from "./skirt-sprites";

const SUNDRESS_SPRITE: readonly string[] = [
  "................",
  ".....c....c.....",
  ".....c....c.....",
  "....cccccccc....",
  "....cdcccccc....",
  "....cccccccc....",
  ".....cccccc.....",
  ".....kkkkkk.....",
  "....cccccccc....",
  "....ccdcccdc....",
  "...cccccccccc...",
  "...cdcccdcccc...",
  "..cccccccccccc..",
  "..ccdcccccdccc..",
  "..dddddddddddd..",
  "................",
];

const STRAWBERRY_SUNDRESS_SPRITE: readonly string[] = [
  "................",
  ".....f....f.....",
  ".....f....f.....",
  "....ffffffff....",
  "....ffffffff....",
  "....ffffffff....",
  ".....ffffff.....",
  ".....rrrrrr.....",
  "....ffffffff....",
  "....ffgfffgf....",
  "...ffffffffff...",
  "...fgfffgffff...",
  "..ffffffffffff..",
  "..ffgffffffgff..",
  "..gggggggggggg..",
  "................",
];

const GINGHAM_DRESS_SPRITE: readonly string[] = [
  "................",
  "................",
  "..ff.ffffff.ff..",
  ".ffffffffffffff.",
  ".ffffffffffffff.",
  "..ff.ffffff.ff..",
  ".....ffffff.....",
  ".....wwwwww.....",
  "....ffffffff....",
  "....fgffffgf....",
  "...ffffffffff...",
  "...fgffffffgf...",
  "..ffffffffffff..",
  "..fgffgffgffgf..",
  "..gggggggggggg..",
  "................",
];

const FLORAL_TEA_DRESS_SPRITE: readonly string[] = [
  "................",
  "..ff.f....f.ff..",
  ".ffffffffffffff.",
  ".ffffffffffffff.",
  "..ff.ffffff.ff..",
  ".....ffffff.....",
  ".....hhhhhh.....",
  "....ffffffff....",
  "....fgffffgf....",
  "....ffffffff....",
  "...fgffffffgf...",
  "...ffffffffff...",
  "..fgffffffffgf..",
  "..ffffffffffff..",
  "..gggggggggggg..",
  "................",
];

const PARTY_DRESS_SPRITE: readonly string[] = [
  "................",
  "................",
  "..cc.cccccc.cc..",
  ".cccccccccccccc.",
  ".cccccccccccccc.",
  "..cc.cccccc.cc..",
  ".....cccccc.....",
  ".....kkkkkk.....",
  "....cccccccc....",
  "...dcdcdcdcdc...",
  "...cccccccccc...",
  "..dcdcdcdcdcdc..",
  ".cccccccccccccc.",
  ".dcdcdcdcdcdcdc.",
  "................",
  "................",
];

const BALL_GOWN_SPRITE: readonly string[] = [
  "................",
  "..cc.cccccc.cc..",
  ".cccccccccccccc.",
  "..cc.cccccc.cc..",
  ".....cccccc.....",
  ".....kkkkkk.....",
  "....cccccccc....",
  "....cdcccdcc....",
  "...cccccccccc...",
  "...ccdcccdccc...",
  "..cccccccccccc..",
  "..cdcccdcccdcc..",
  ".cccccccccccccc.",
  ".ccdcccdcccdccc.",
  "cddddddddddddddd",
  "................",
];

const STARLIGHT_GOWN_SPRITE: readonly string[] = [
  "................",
  ".....f....f.....",
  "...ffffffffff...",
  "..ffffffffffff..",
  "..ff.ffffff.ff..",
  "..ff.ffffff.ff..",
  "..ff.hhhhhh.ff..",
  "..ff.ffffff.ff..",
  "....ffffffff....",
  "....ffgfffgf....",
  "...ffffffffff...",
  "...fgffffgfff...",
  "..ffffffffffff..",
  "..fgfffgffffgf..",
  ".gggggggggggggg.",
  "................",
];

const PUFF_SLEEVE_BLOUSE_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "..cc.cccccc.cc..",
  ".cccccccccccccc.",
  ".cccccccccccccc.",
  ".cccccccccccccc.",
  "..dd.cccccc.dd..",
  ".....cccccc.....",
  ".....ccdccc.....",
  ".....cccccc.....",
  ".....ccdccc.....",
  ".....dddddd.....",
  "................",
  "................",
  "................",
];

const CANDY_STRIPE_TOP_SPRITE: readonly string[] = [
  "................",
  "................",
  "....fff..fff....",
  "..ffffffffffff..",
  ".ffffffffffffff.",
  ".ffffffffffffff.",
  ".fgffffffffffgf.",
  "..gg.ffffff.gg..",
  ".....ffffff.....",
  ".....ffffff.....",
  ".....ffffff.....",
  ".....ffffff.....",
  ".....gggggg.....",
  "................",
  "................",
  "................",
];

const WHITE_SASH: SpritePalette = { w: [250, 250, 252, 255] };
const RED_SASH: SpritePalette = { r: [225, 29, 72, 255] };

/** Every dress item's icon renderer, keyed by item type. */
export const DRESS_SPRITES: Record<DressItemTypeId, () => IPixelImage> = {
  ...SKIRT_SPRITES,
  sundress: () => rasterizeSprite(SUNDRESS_SPRITE, CLOTH_PALETTE),
  strawberry_sundress: () => printed("strawberry_sundress", STRAWBERRY_SUNDRESS_SPRITE, RED_SASH),
  gingham_dress: () => printed("gingham_dress", GINGHAM_DRESS_SPRITE, WHITE_SASH),
  floral_tea_dress: () => printed("floral_tea_dress", FLORAL_TEA_DRESS_SPRITE),
  party_dress: () => rasterizeSprite(PARTY_DRESS_SPRITE, CLOTH_PALETTE),
  ball_gown: () => rasterizeSprite(BALL_GOWN_SPRITE, CLOTH_PALETTE),
  starlight_gown: () => printed("starlight_gown", STARLIGHT_GOWN_SPRITE),
  puff_sleeve_blouse: () => rasterizeSprite(PUFF_SLEEVE_BLOUSE_SPRITE, CLOTH_PALETTE),
  candy_stripe_top: () => printed("candy_stripe_top", CANDY_STRIPE_TOP_SPRITE),
};
