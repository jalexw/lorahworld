// Lily: a trumpet of curling petals on a tall leafy stem — a white lily
// with golden stamens, or a speckled orange tiger lily.

import type { IPixelImage, RGBA } from "../pixel-textures";
import { rasterizeSprite, shadeRGBA } from "../sprite-raster";
import { STEM_PALETTE } from "./shared";

/** Each look's petal colour and the colour of its stamens or speckles. */
export const LILY_COLORS = {
  white: { petal: [246, 244, 236, 255], mark: [214, 164, 36, 255] },
  tiger: { petal: [242, 122, 32, 255], mark: [70, 30, 20, 255] },
} as const satisfies Record<string, { petal: RGBA; mark: RGBA }>;

export type LilyVariant = keyof typeof LILY_COLORS;
export const LILY_VARIANTS = Object.keys(LILY_COLORS) as readonly LilyVariant[];

// `p` is the petal colour, `P` its shadow, `d` the stamens or speckles.
const LILY_SPRITE: readonly string[] = [
  "................",
  "...p.......p....",
  "...pp..d..pp....",
  "....pPpdpPp.....",
  ".....pPdPp......",
  ".....pdPdp......",
  "......pPp.......",
  ".......p........",
  ".......s........",
  "......Gs........",
  ".....GGs.G......",
  ".......sGG......",
  "......Gs........",
  ".....GGs........",
  ".......s........",
  "................",
];

export function renderLilySprite(variant: LilyVariant): IPixelImage {
  const { petal, mark } = LILY_COLORS[variant];
  return rasterizeSprite(LILY_SPRITE, {
    ...STEM_PALETTE,
    p: petal,
    P: shadeRGBA(petal, 0.84),
    d: mark,
  });
}
