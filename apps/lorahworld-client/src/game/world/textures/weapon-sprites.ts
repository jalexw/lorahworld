// weapon-sprites.ts
//
// The hotbar icon of the sword (see @lorahworld/common/Inventory's
// weapon-item-types), hand-drawn as a 16×16 palette sprite like the tools:
// the blade on the diagonal, point up and right, a brass crossguard across
// it and the leather grip below. The palette matches the 3D model
// (`game/items/SwordModel.tsx`).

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

export const WEAPON_SPRITES: Record<WeaponItemTypeId, () => IPixelImage> = {
  iron_sword: () => rasterizeSprite(IRON_SWORD_SPRITE, IRON_SWORD_PALETTE),
};
