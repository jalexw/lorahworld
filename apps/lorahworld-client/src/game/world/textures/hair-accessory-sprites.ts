// hair-accessory-sprites.ts
//
// The hotbar icons of the pieces worn in the hair (see @lorahworld/common's
// hair-accessory-item-types.ts): the headband, the hair bow and the ribbon
// in light greys for their dye to multiply over (see `ItemSlotContents`),
// the polka-dot bow in its print (`printed-sprite.ts`), and the flower
// crown, the tiara and the princess crown in their own colours.

import type { HairAccessoryItemTypeId } from "@lorahworld/common/Inventory";
import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";
import { CLOTH_PALETTE } from "./cloth-palette";
import { rasterizePrintedItemSprite as printed } from "./printed-sprite";

const HEADBAND_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "................",
  "......cccc......",
  "....cccccccc....",
  "...ccd....dcc...",
  "..ccd......dcc..",
  "..cd........dc..",
  ".ccd........dcc.",
  ".cd..........dc.",
  ".cd..........dc.",
  ".dk..........kd.",
  "................",
  "................",
  "................",
];

const HAIR_BOW_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  ".cc..........cc.",
  ".cccc......cccc.",
  ".ccccc....ccccc.",
  ".cdcccc..ccccdc.",
  ".cdccccckkcccdc.",
  ".cdcccckkkccccc.",
  ".ccccc.kk.ccccc.",
  ".cccc.cdcc.cccc.",
  ".cc..cdc.dc..cc.",
  ".....dc...cd....",
  "....cd.....dc...",
  "................",
  "................",
];

const POLKA_DOT_BOW_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  ".ff..........ff.",
  ".ffff......ffff.",
  ".fffff....fffff.",
  ".fgffff..ffffgf.",
  ".fgfffffhhfffgf.",
  ".fgffffhhhfffff.",
  ".fffff.hh.fffff.",
  ".ffff.fgff.ffff.",
  ".ff..fgf.gf..ff.",
  ".....gf...fg....",
  "....fg.....gf...",
  "................",
  "................",
];

const HAIR_RIBBON_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "................",
  "....cccccccc....",
  "..cccccccccccc..",
  ".cc..........cc.",
  "cd............dc",
  "cc.............c",
  "cd.......cc.cc.c",
  "c........ckkkcd.",
  ".........cdkdc..",
  "..........d..d..",
  ".........d....d.",
  "................",
  "................",
];

const FLOWER_CROWN_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  ".....pgwgygp....",
  "...yggg...gggw..",
  "..pg.........gp.",
  ".gg...........gg",
  ".wg...........gy",
  ".gg...........gg",
  "..pg.........gp.",
  "...wggg...gggy..",
  ".....ygpgwgp....",
  "................",
  "................",
  "................",
  "................",
];

const TIARA_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  ".......s........",
  "......sss.......",
  "...s..sps..s....",
  "..sss.sps.sss...",
  "..sps.sss.sps...",
  ".ssssssssssssss.",
  ".s............s.",
  ".s............s.",
  ".s............s.",
  "................",
  "................",
  "................",
  "................",
];

const PRINCESS_CROWN_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "...w....w....w..",
  "...y...yyy...y..",
  "...yy..yyy..yy..",
  "...yyy.yyy.yyy..",
  "...yyyyyyyyyyy..",
  "...yyyyyryyyyy..",
  "...oyyyrrryyyo..",
  "...yyyyyryyyyy..",
  "...ooooooooooo..",
  "................",
  "................",
  "................",
  "................",
];

const FLOWER_CROWN_PALETTE: SpritePalette = {
  g: [77, 124, 15, 255], // the vine and leaves
  p: [249, 168, 212, 255], // pink petals
  w: [255, 255, 255, 255], // white petals
  y: [253, 224, 138, 255], // yellow petals
};

const TIARA_PALETTE: SpritePalette = {
  s: [214, 220, 230, 255], // silver
  p: [244, 114, 182, 255], // the pink gems
};

const CROWN_PALETTE: SpritePalette = {
  y: [229, 181, 58, 255], // gold
  o: [176, 128, 30, 255], // the band's shadowed rim
  w: [253, 246, 236, 255], // pearls
  r: [225, 29, 72, 255], // the ruby
};

/** Every hair accessory's icon renderer, keyed by item type. */
export const HAIR_ACCESSORY_SPRITES: Record<HairAccessoryItemTypeId, () => IPixelImage> = {
  headband: () => rasterizeSprite(HEADBAND_SPRITE, CLOTH_PALETTE),
  hair_bow: () => rasterizeSprite(HAIR_BOW_SPRITE, CLOTH_PALETTE),
  polka_dot_bow: () => printed("polka_dot_bow", POLKA_DOT_BOW_SPRITE),
  hair_ribbon: () => rasterizeSprite(HAIR_RIBBON_SPRITE, CLOTH_PALETTE),
  flower_crown: () => rasterizeSprite(FLOWER_CROWN_SPRITE, FLOWER_CROWN_PALETTE),
  tiara: () => rasterizeSprite(TIARA_SPRITE, TIARA_PALETTE),
  princess_crown: () => rasterizeSprite(PRINCESS_CROWN_SPRITE, CROWN_PALETTE),
};
