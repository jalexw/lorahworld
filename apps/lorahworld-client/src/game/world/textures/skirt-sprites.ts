// skirt-sprites.ts
//
// The hotbar icons of the skirts beyond the first three (see
// @lorahworld/common's dress-item-types.ts): the tutu and the tiered ruffle
// skirt in light greys for their dye to multiply over (see
// `ItemSlotContents`), and the printed polka-dot, gingham and sweetheart
// skirts in their own prints (`printed-sprite.ts`).

import type { DressItemTypeId } from "@lorahworld/common/Inventory";
import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";
import { CLOTH_PALETTE } from "./cloth-palette";
import { rasterizePrintedItemSprite as printed } from "./printed-sprite";

const TUTU_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "................",
  ".....kkkkkk.....",
  ".....cccccc.....",
  "...ccdccccdcc...",
  "..ccccccccccccc.",
  ".cdccdccdccdccd.",
  "cccccccccccccccc",
  ".dcdcdcdcdcdcdc.",
  "..d.d..d..d.d...",
  "................",
  "................",
  "................",
  "................",
];

const RUFFLE_SKIRT_SPRITE: readonly string[] = [
  "................",
  "................",
  ".....kkkkkk.....",
  ".....cccccc.....",
  ".....cccccc.....",
  "....dcdcdcdc....",
  "....cccccccc....",
  "....cccccccc....",
  "...dcdcdcdcdc...",
  "...cccccccccc...",
  "..cccccccccccc..",
  "..dcdcdcdcdcdc..",
  ".cccccccccccccc.",
  ".dcdcdcdcdcdcdc.",
  "................",
  "................",
];

const POLKA_DOT_SKIRT_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  ".....hhhhhh.....",
  ".....ffffff.....",
  "....ffffffff....",
  "....ffgffgff....",
  "...ffffffffff...",
  "...fgffffffgf...",
  "..ffffffffffff..",
  "..fgfffgffffgf..",
  ".ffffffffffffff.",
  ".fgffgfffgffgff.",
  ".gggggggggggggg.",
  "................",
  "................",
];

const GINGHAM_SKIRT_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "................",
  ".....hhhhhh.....",
  ".....ffffff.....",
  "....fgfgfgff....",
  "....fgfgfgff....",
  "...ffgfgfgfgf...",
  "...ffgfgfgfgf...",
  "..fgfgfgfgfgff..",
  "..fgfgfgfgfgff..",
  "..gggggggggggg..",
  "................",
  "................",
  "................",
];

const HEART_SKIRT_SPRITE: readonly string[] = [
  "................",
  "................",
  ".....hhhhhh.....",
  ".....ffffff.....",
  ".....ffffff.....",
  "....ffffffff....",
  "....fffgffff....",
  "....ffffffff....",
  "...fffffgffff...",
  "...ffffffffff...",
  "...fffgfffff....",
  "..ffffffffffff..",
  "..ffffffgfffff..",
  "..gggggggggggg..",
  "................",
  "................",
];

/** The skirts' icon renderers, keyed by item type. */
export const SKIRT_SPRITES = {
  tutu: () => rasterizeSprite(TUTU_SPRITE, CLOTH_PALETTE),
  ruffle_skirt: () => rasterizeSprite(RUFFLE_SKIRT_SPRITE, CLOTH_PALETTE),
  polka_dot_skirt: () => printed("polka_dot_skirt", POLKA_DOT_SKIRT_SPRITE),
  gingham_skirt: () => printed("gingham_skirt", GINGHAM_SKIRT_SPRITE),
  heart_skirt: () => printed("heart_skirt", HEART_SKIRT_SPRITE),
} as const satisfies Partial<Record<DressItemTypeId, () => IPixelImage>>;
