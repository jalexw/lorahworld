// outfit-sprites.ts
//
// The hotbar icons of the outfit pieces beyond the first clothes (see
// clothing-sprites.ts and @lorahworld/common's outfit-item-types.ts): the
// knit cap, the cloth tunic, the wizard's robe, leather boots and the iron
// armour, hand-drawn as 16×16 palette sprites. The dyeable pieces are light
// greys for the dye to multiply over; the boots and the armour carry their
// own colours.

import type { OutfitItemTypeId } from "@lorahworld/common/Inventory";
import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";
import { CLOTH_PALETTE } from "./cloth-palette";

/** Polished iron: lit plate, plate, shadowed plate and the dark rims and rivets. */
const IRON_PALETTE: SpritePalette = {
  h: [228, 233, 238, 255],
  m: [176, 184, 193, 255],
  n: [136, 145, 155, 255],
  o: [86, 93, 102, 255],
};

const LEATHER_PALETTE: SpritePalette = {
  l: [124, 80, 44, 255], // tanned hide
  d: [88, 56, 30, 255], // shadow
  s: [52, 34, 20, 255], // the sole
  t: [196, 160, 110, 255], // laces
};

const KNIT_CAP_SPRITE: readonly string[] = [
  "................",
  "......cccc......",
  ".....cccccc.....",
  "......cccc......",
  ".....cccccc.....",
  "....cccccccc....",
  "...ccdccdccdc...",
  "...cdccdccdcc...",
  "..ccdccdccdccc..",
  "..cdccdccdccdc..",
  "..kkkkkkkkkkkk..",
  "..dkdkdkdkdkdk..",
  "..kdkdkdkdkdkd..",
  "..kkkkkkkkkkkk..",
  "................",
  "................",
];

const CLOTH_TUNIC_SPRITE: readonly string[] = [
  "................",
  "....ccc..ccc....",
  "..cccccddccccc..",
  ".cccccccccccccc.",
  ".ccdcccccccccdc.",
  ".cd.cccccccc.dc.",
  ".cd.cccccccc.dc.",
  ".cd.ccccdccc.dc.",
  ".kk.kkkkkkkk.kk.",
  "....cccccccc....",
  "...ccccdccccc...",
  "...cccccdcccc...",
  "..cccdccccdccc..",
  "..cccccccccccc..",
  "..kkkkkkkkkkkk..",
  "................",
];

const WIZARD_ROBE_SPRITE: readonly string[] = [
  "................",
  "......c..c......",
  "....ccccdccc....",
  "...cccccccccc...",
  "..ccdcccccccdcc.",
  ".ccd.cccccc.dcc.",
  ".cd..cccdcc..dc.",
  "ckk..cccccc..kkc",
  ".....ccdccc.....",
  "....cccccdcc....",
  "....ccdccccc....",
  "...cccccdcccc...",
  "...ccdcccccdc...",
  "..cccccdccccdc..",
  "..kkkkkkkkkkkk..",
  "................",
];

const LEATHER_BOOTS_SPRITE: readonly string[] = [
  "................",
  "................",
  "...dddd...dddd..",
  "...lltl...lltl..",
  "...ltll...ltll..",
  "...lltl...lltl..",
  "...ltll...ltll..",
  "...llll...llll..",
  "...lllll..lllll.",
  "..llllll.llllll.",
  "..lllllldlllllld",
  "..ssssssssssssss",
  "................",
  "................",
  "................",
  "................",
];

const IRON_HELMET_SPRITE: readonly string[] = [
  "................",
  ".......oo.......",
  ".....hmmmmn.....",
  "....hmmomnnn....",
  "...hmmmommnnn...",
  "...hmmmommmnn...",
  "..hmmmmommmnnn..",
  "..mmmmmommmmnn..",
  "..oooooooooooo..",
  "..ohohohohohoo..",
  "..oooooooooooo..",
  "......mo........",
  "......mo........",
  "......oo........",
  "................",
  "................",
];

const IRON_CUIRASS_SPRITE: readonly string[] = [
  "................",
  "..ooo......ooo..",
  ".ohmmo....ommno.",
  ".hmmmmooooommmn.",
  ".ommhmmmmmmmnno.",
  "..ohmmmmommmno..",
  "...hmmmmommmn...",
  "...hmmmmommmn...",
  "...hmmmmommmn...",
  "...mmmmmommmn...",
  "....mmmmommn....",
  "...oooooooooo...",
  "...onononononoo.",
  "...oooooooooo...",
  "................",
  "................",
];

const IRON_GREAVES_SPRITE: readonly string[] = [
  "................",
  "....oooooooo....",
  "....hmmmmmmn....",
  "....hmmoommn....",
  "....hmm..mmn....",
  "....hmn..hmn....",
  "...ohmno.ohmno..",
  "...ommmo.ommmo..",
  "....hmn..hmn....",
  "....hmn..hmn....",
  "....hmn..hmn....",
  "....mmn..mmn....",
  "....ooo..ooo....",
  "................",
  "................",
  "................",
];

const IRON_BOOTS_SPRITE: readonly string[] = [
  "................",
  "................",
  "...oooo...oooo..",
  "...hmmn...hmmn..",
  "...hmmn...hmmn..",
  "...hmmn...hmmn..",
  "...oooo...oooo..",
  "...hmmn...hmmn..",
  "...hmmmn..hmmmn.",
  "..hmmmmn.hmmmmn.",
  "..hmmmmmnhmmmmmn",
  "..oooooooooooooo",
  "................",
  "................",
  "................",
  "................",
];

/** Every outfit piece's icon renderer, keyed by item type. */
export const OUTFIT_SPRITES: Record<OutfitItemTypeId, () => IPixelImage> = {
  knit_cap: () => rasterizeSprite(KNIT_CAP_SPRITE, CLOTH_PALETTE),
  cloth_tunic: () => rasterizeSprite(CLOTH_TUNIC_SPRITE, CLOTH_PALETTE),
  wizard_robe: () => rasterizeSprite(WIZARD_ROBE_SPRITE, CLOTH_PALETTE),
  leather_boots: () => rasterizeSprite(LEATHER_BOOTS_SPRITE, LEATHER_PALETTE),
  iron_helmet: () => rasterizeSprite(IRON_HELMET_SPRITE, IRON_PALETTE),
  iron_cuirass: () => rasterizeSprite(IRON_CUIRASS_SPRITE, IRON_PALETTE),
  iron_greaves: () => rasterizeSprite(IRON_GREAVES_SPRITE, IRON_PALETTE),
  iron_boots: () => rasterizeSprite(IRON_BOOTS_SPRITE, IRON_PALETTE),
};
