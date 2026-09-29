// Dandelion: a round head on a bare stalk over a rosette of toothed leaves —
// a yellow bloom, or the white puffball it goes to seed as.

import type { IPixelImage, RGBA } from "../pixel-textures";
import { rasterizeSprite, shadeRGBA } from "../sprite-raster";
import { STEM_PALETTE } from "./shared";

export const DANDELION_HEAD_COLORS = {
  yellow: [248, 212, 40, 255],
  seed: [240, 240, 234, 255],
} as const satisfies Record<string, RGBA>;

export type DandelionVariant = keyof typeof DANDELION_HEAD_COLORS;
export const DANDELION_VARIANTS = Object.keys(
  DANDELION_HEAD_COLORS,
) as readonly DandelionVariant[];

// `p` is the head, `P` its tufts in shadow.
const DANDELION_SPRITE: readonly string[] = [
  "................",
  "................",
  "......ppp.......",
  ".....ppppp......",
  "....ppPpPpp.....",
  "....pppPppp.....",
  "....ppPpPpp.....",
  ".....ppppp......",
  "......ppp.......",
  ".......s........",
  ".......s........",
  ".......s........",
  "...G.G.s.G.G....",
  "...GGGGsGGGG....",
  "....GG.s.GG.....",
  "................",
];

export function renderDandelionSprite(variant: DandelionVariant): IPixelImage {
  const head: RGBA = DANDELION_HEAD_COLORS[variant];
  return rasterizeSprite(DANDELION_SPRITE, {
    ...STEM_PALETTE,
    p: head,
    P: shadeRGBA(head, 0.82),
  });
}
