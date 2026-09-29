// log-face-textures.ts
//
// Every tree kind's log as a pair of face recipes: bark stripes (and any
// flecks — the birch's black scores, the jungle's moss) on the sides, and
// growth rings inside a bark rim on the cut ends. Spread into
// BLOCK_FACE_TEXTURE_RECIPES by block-face-textures.ts.

import type { BlockType } from "@lorahworld/common/Blocks";
import type { RGB } from "./pixel-textures";
import type { IBlockFaceTextureRecipes } from "./block-face-textures";

export interface ILogLook {
  readonly seed: number;
  /** Bark: the base colour, the darker stripes, and any flecks on it. */
  readonly bark: RGB;
  readonly bark_stripe: RGB;
  readonly bark_flecks?: readonly { chance: number; color: RGB }[];
  /** End grain: the pale wood and the darker growth rings. */
  readonly grain: RGB;
  readonly ring: RGB;
}

/** A log: bark stripes on the sides, growth rings inside a bark rim on the ends. */
export function logRecipes(look: ILogLook): IBlockFaceTextureRecipes {
  return {
    side: {
      seed: look.seed,
      base: look.bark,
      contrast: 0.12,
      bark: { color: look.bark_stripe, period: 4 },
      flecks: look.bark_flecks,
    },
    top: {
      seed: (look.seed ^ 0x7ab1e) >>> 0,
      base: look.grain,
      contrast: 0.08,
      rings: { color: look.ring, spacing: 3, wobble: 0.6, rim: look.bark_stripe },
    },
  };
}

export const LOG_FACE_TEXTURE_RECIPES: Partial<
  Record<BlockType, IBlockFaceTextureRecipes>
> = {
  // The oak log: warm brown bark, honey-coloured end grain.
  WOOD_LOG: logRecipes({
    seed: 0x0b3c,
    bark: [110, 74, 36],
    bark_stripe: [78, 50, 22],
    bark_flecks: [{ chance: 0.03, color: [136, 96, 52] }],
    grain: [188, 148, 96],
    ring: [128, 92, 50],
  }),
  // The pine: dark, flaky, reddish bark around pale resinous wood.
  PINE_LOG: logRecipes({
    seed: 0x91e0,
    bark: [92, 58, 34],
    bark_stripe: [58, 36, 20],
    bark_flecks: [{ chance: 0.04, color: [122, 82, 50] }],
    grain: [206, 172, 120],
    ring: [150, 110, 66],
  }),
  // The acacia: grey bark, orange heartwood.
  ACACIA_LOG: logRecipes({
    seed: 0xaca0,
    bark: [104, 92, 78],
    bark_stripe: [70, 62, 52],
    bark_flecks: [{ chance: 0.03, color: [132, 120, 104] }],
    grain: [178, 104, 60],
    ring: [126, 66, 36],
  }),
  // The jungle giant: olive bark flecked with moss, tight rings.
  JUNGLE_LOG: logRecipes({
    seed: 0x1a9e,
    bark: [96, 78, 40],
    bark_stripe: [62, 50, 26],
    bark_flecks: [
      { chance: 0.05, color: [74, 116, 52] }, // moss
      { chance: 0.02, color: [128, 104, 58] },
    ],
    grain: [170, 132, 84],
    ring: [118, 88, 50],
  }),
  // The cherry: glossy dark bark banded with pale lenticels, rosy heartwood.
  CHERRY_LOG: logRecipes({
    seed: 0xc4e1,
    bark: [78, 48, 44],
    bark_stripe: [50, 30, 28],
    bark_flecks: [{ chance: 0.05, color: [150, 118, 104] }],
    grain: [206, 150, 136],
    ring: [150, 92, 84],
  }),
  // The dead log: bleached grey bark, dry grey wood, faint rings.
  DEAD_LOG: logRecipes({
    seed: 0xdead,
    bark: [118, 112, 104],
    bark_stripe: [78, 72, 66],
    bark_flecks: [{ chance: 0.04, color: [150, 144, 136] }],
    grain: [176, 168, 156],
    ring: [128, 120, 110],
  }),
  // The birch: papery white bark scored with black, pale cream wood.
  BIRCH_LOG: logRecipes({
    seed: 0xb1c3,
    bark: [218, 214, 202],
    bark_stripe: [180, 174, 164],
    bark_flecks: [
      { chance: 0.09, color: [44, 40, 38] }, // the black scores
      { chance: 0.03, color: [150, 142, 132] },
    ],
    grain: [224, 208, 172],
    ring: [180, 158, 118],
  }),
  // The maple: furrowed grey-brown bark around warm, honey-coloured wood.
  MAPLE_LOG: logRecipes({
    seed: 0x3a91,
    bark: [104, 88, 72],
    bark_stripe: [68, 56, 44],
    bark_flecks: [{ chance: 0.04, color: [134, 118, 100] }],
    grain: [214, 170, 110],
    ring: [158, 114, 62],
  }),
  // The aspen: smooth greenish-white bark marked with dark knots like
  // eyes, pale wood.
  ASPEN_LOG: logRecipes({
    seed: 0xa59e,
    bark: [206, 212, 190],
    bark_stripe: [170, 178, 154],
    bark_flecks: [
      { chance: 0.05, color: [52, 48, 44] }, // the dark knots
      { chance: 0.03, color: [150, 160, 136] },
    ],
    grain: [226, 214, 182],
    ring: [184, 166, 126],
  }),
};
