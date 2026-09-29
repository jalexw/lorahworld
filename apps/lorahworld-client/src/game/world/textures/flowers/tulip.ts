// Tulip: a cup-shaped bloom on a straight stalk, in several colours.

import type { IPixelImage, RGBA } from "../pixel-textures";
import { rasterizeSprite, shadeRGBA } from "../sprite-raster";
import { STEM_PALETTE } from "./shared";

export const TULIP_PETAL_COLORS = {
  pink: [236, 96, 154, 255],
  orange: [240, 130, 40, 255],
  purple: [140, 70, 190, 255],
} as const satisfies Record<string, RGBA>;

export type TulipVariant = keyof typeof TULIP_PETAL_COLORS;
export const TULIP_VARIANTS = Object.keys(
  TULIP_PETAL_COLORS,
) as readonly TulipVariant[];

// `p` is the petal colour, `d` its shadow between the petals.
const TULIP_SPRITE: readonly string[] = [
  "................",
  ".....p.p.p......",
  ".....ppppp......",
  ".....pdpdp......",
  ".....ppppp......",
  "......ddd.......",
  ".......s........",
  ".......s........",
  "....G..s..G.....",
  "....GG.s.GG.....",
  ".....GGsGG......",
  "......GsG.......",
  ".......s........",
  ".......s........",
  ".......s........",
  "................",
];

export function renderTulipSprite(variant: TulipVariant): IPixelImage {
  const petal: RGBA = TULIP_PETAL_COLORS[variant];
  return rasterizeSprite(TULIP_SPRITE, {
    ...STEM_PALETTE,
    p: petal,
    d: shadeRGBA(petal, 0.7),
  });
}
