// spell-sprites/shared.ts
//
// What every school's spell icons share: the record they fill and each
// school's palette — the same outline / body / highlight / core ramp
// (`o` / `m` / `l` / `c`) the comet icons use, so a school reads by its
// colours whatever the shape.

import type { SpellId } from "@lorahworld/common/Combat";
import type { IPixelImage } from "../pixel-textures";
import type { SpritePalette } from "../sprite-raster";

/** A school's spell icons, keyed by spell id (see `SpellDefinition.icon_path`). */
export type SpellIconSprites = Partial<Record<SpellId, () => IPixelImage>>;

export const FIRE: SpritePalette = {
  o: [217, 79, 0, 255],
  m: [255, 122, 26, 255],
  l: [255, 210, 63, 255],
  c: [255, 243, 176, 255],
};
export const WATER: SpritePalette = {
  o: [24, 96, 196, 255],
  m: [73, 160, 255, 255],
  l: [150, 215, 255, 255],
  c: [230, 248, 255, 255],
};
export const WIND: SpritePalette = {
  o: [95, 179, 154, 255],
  m: [184, 245, 230, 255],
  l: [242, 255, 251, 255],
  c: [255, 255, 255, 255],
};
export const EARTH: SpritePalette = {
  o: [77, 59, 34, 255],
  m: [140, 115, 81, 255],
  l: [179, 154, 112, 255],
  c: [217, 201, 162, 255],
};
export const LIFE: SpritePalette = {
  o: [31, 157, 69, 255],
  m: [94, 232, 120, 255],
  l: [216, 255, 224, 255],
  c: [244, 255, 246, 255],
  y: [255, 210, 63, 255],
};
/** Arcane magic: pale violet light running to white. */
export const ARCANE: SpritePalette = {
  o: [110, 72, 190, 255],
  m: [168, 136, 240, 255],
  l: [220, 206, 255, 255],
  c: [255, 255, 255, 255],
};
/** Frost magic: icy blue rimed white — paler and greener than water. */
export const FROST: SpritePalette = {
  o: [52, 124, 176, 255],
  m: [132, 204, 238, 255],
  l: [204, 240, 255, 255],
  c: [255, 255, 255, 255],
};
/** Enchantment: warm gold over pearl. */
export const ENCHANTMENT: SpritePalette = {
  o: [166, 110, 22, 255],
  m: [232, 182, 62, 255],
  l: [255, 226, 138, 255],
  c: [255, 250, 228, 255],
  p: [236, 228, 244, 255],
};
