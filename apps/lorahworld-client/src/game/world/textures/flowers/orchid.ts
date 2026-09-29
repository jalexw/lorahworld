// Orchid: a showy bloom with a contrasting lip and a smaller bud on an
// arching stalk, over broad leaves — in pink, purple or white.

import type { IPixelImage, RGBA } from "../pixel-textures";
import { rasterizeSprite, shadeRGBA } from "../sprite-raster";
import { STEM_PALETTE } from "./shared";

/** Each look's petal colour and the colour of its lip. */
export const ORCHID_COLORS = {
  pink: { petal: [240, 120, 190, 255], lip: [252, 226, 110, 255] },
  purple: { petal: [150, 74, 196, 255], lip: [246, 240, 250, 255] },
  white: { petal: [246, 242, 244, 255], lip: [230, 96, 160, 255] },
} as const satisfies Record<string, { petal: RGBA; lip: RGBA }>;

export type OrchidVariant = keyof typeof ORCHID_COLORS;
export const ORCHID_VARIANTS = Object.keys(ORCHID_COLORS) as readonly OrchidVariant[];

// `p` is the petal colour, `P` its shadow, `l` the lip, `d` the throat.
const ORCHID_SPRITE: readonly string[] = [
  "................",
  "......ppp.......",
  "...pp.pPp.pp....",
  "...pppPPPppp....",
  "....ppPlPpp.....",
  ".....pplpp......",
  "......ldl.......",
  ".......s........",
  "........s..pp...",
  "........s.pPp...",
  "........s.sll...",
  ".......ss.......",
  "..GGG..s..GGG...",
  "...GGGGsGGGG....",
  ".....GGGGG......",
  "................",
];

export function renderOrchidSprite(variant: OrchidVariant): IPixelImage {
  const { petal, lip } = ORCHID_COLORS[variant];
  return rasterizeSprite(ORCHID_SPRITE, {
    ...STEM_PALETTE,
    p: petal,
    P: shadeRGBA(petal, 0.8),
    l: lip,
    d: [90, 30, 70, 255],
  });
}
