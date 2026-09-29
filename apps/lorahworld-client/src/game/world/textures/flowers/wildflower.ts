// Wildflower: a wobbly stem with two leaves and a five-petal head, in one
// of four petal colours.

import type { IPixelImage, RGBA } from "../pixel-textures";
import { rasterizeSprite } from "../sprite-raster";
import { STEM_PALETTE } from "./shared";

export const FLOWER_PETAL_COLORS = {
  red: [214, 52, 52, 255],
  yellow: [244, 206, 62, 255],
  blue: [88, 118, 226, 255],
  white: [238, 238, 232, 255],
} as const satisfies Record<string, RGBA>;

export type FlowerVariant = keyof typeof FLOWER_PETAL_COLORS;
export const FLOWER_VARIANTS = Object.keys(
  FLOWER_PETAL_COLORS,
) as readonly FlowerVariant[];

// `p` is the petal colour of the variant, `c` the centre.
const WILDFLOWER_SPRITE: readonly string[] = [
  "................",
  "......ppp.......",
  ".....ppppp......",
  ".....ppcpp......",
  ".....ppppp......",
  "......ppp.......",
  ".......s........",
  ".......s........",
  "......Gs........",
  ".....GGs........",
  ".......sG.......",
  ".......sGG......",
  ".......s........",
  ".......s........",
  ".......s........",
  "................",
];

export function renderFlowerSprite(variant: FlowerVariant): IPixelImage {
  const petal: RGBA = FLOWER_PETAL_COLORS[variant];
  // A white flower gets a yellow heart, everything else a dark one, so the
  // centre always reads against its petals.
  const center: RGBA =
    variant === "white" ? [244, 206, 62, 255] : [58, 36, 20, 255];
  return rasterizeSprite(WILDFLOWER_SPRITE, { ...STEM_PALETTE, p: petal, c: center });
}
