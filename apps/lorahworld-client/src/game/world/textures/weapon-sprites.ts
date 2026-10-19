// weapon-sprites.ts
//
// The hotbar icons of the weapons (see @lorahworld/common/Inventory's
// weapon-item-types), hand-drawn as 16×16 palette sprites like the tools.
// The sword: the blade on the diagonal, point up and right, a brass
// crossguard across it and the leather grip below. The battleaxe: the haft
// on the same diagonal, its crescent head biting up and left, a spike on
// the back and leather wraps at the grip. The palettes match the 3D models
// (`game/items/SwordModel.tsx`, `game/items/BattleaxeModel.tsx`).

import type { WeaponItemTypeId } from "@lorahworld/common/Inventory";
import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

const IRON_SWORD_SPRITE: readonly string[] = [
  "................",
  "..............H.",
  ".............Hb.",
  "............Hbd.",
  "...........Hbd..",
  "..........Hbd...",
  ".........Hbd....",
  "........Hbd.....",
  ".......Hbd......",
  "..g...Hbd.......",
  "...g.Hbd........",
  "....GGd.........",
  "...wGg..........",
  "..w...g.........",
  ".p..............",
  "................",
];

export const IRON_SWORD_PALETTE: SpritePalette = {
  H: [206, 212, 218, 255], // the honed edge
  b: [150, 156, 163, 255], // iron
  d: [96, 101, 108, 255], // iron, the shaded flat
  g: [176, 137, 62, 255], // brass crossguard
  G: [214, 170, 82, 255], // brass, catching the light
  w: [90, 58, 34, 255], // leather-wrapped grip
  p: [214, 170, 82, 255], // brass pommel
};

const IRON_BATTLEAXE_SPRITE: readonly string[] = [
  "................",
  "......HHH.......",
  ".....HbbbH......",
  "....Hbbbbbd..b..",
  "...Hbbbbbdd.bb..",
  "...Hbbbbdkhdb...",
  "...Hbbbdkhddd...",
  "....Hbdkhd.d....",
  ".....Hkhd.......",
  "......kh........",
  ".....kh.........",
  "....ww..........",
  "...kw...........",
  "..kh............",
  ".pk.............",
  "................",
];

export const IRON_BATTLEAXE_PALETTE: SpritePalette = {
  H: [206, 212, 218, 255], // the honed edge
  b: [150, 156, 163, 255], // iron
  d: [96, 101, 108, 255], // iron, the socket and the shaded back
  h: [150, 104, 58, 255], // the ash haft
  k: [105, 70, 38, 255], // the haft, shaded
  w: [70, 45, 28, 255], // leather wrapped round the grip
  p: [96, 101, 108, 255], // the iron butt cap
};

export const WEAPON_SPRITES: Record<WeaponItemTypeId, () => IPixelImage> = {
  iron_sword: () => rasterizeSprite(IRON_SWORD_SPRITE, IRON_SWORD_PALETTE),
  iron_battleaxe: () => rasterizeSprite(IRON_BATTLEAXE_SPRITE, IRON_BATTLEAXE_PALETTE),
};
