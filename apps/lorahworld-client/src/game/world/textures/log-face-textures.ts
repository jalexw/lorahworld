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
      contrast: 0.1,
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
    bark: [128, 88, 54],
    bark_stripe: [96, 64, 40],
    bark_flecks: [{ chance: 0.03, color: [156, 114, 74] }],
    grain: [214, 172, 116],
    ring: [168, 124, 76],
  }),
  // The pine: dark, flaky, reddish bark around pale resinous wood.
  PINE_LOG: logRecipes({
    seed: 0x91e0,
    bark: [110, 72, 48],
    bark_stripe: [76, 48, 32],
    bark_flecks: [{ chance: 0.04, color: [140, 98, 66] }],
    grain: [222, 190, 140],
    ring: [174, 132, 88],
  }),
  // The acacia: grey bark, orange heartwood.
  ACACIA_LOG: logRecipes({
    seed: 0xaca0,
    bark: [122, 110, 96],
    bark_stripe: [88, 78, 68],
    bark_flecks: [{ chance: 0.03, color: [150, 138, 122] }],
    grain: [206, 130, 82],
    ring: [158, 92, 58],
  }),
  // The jungle giant: olive bark flecked with moss, tight rings.
  JUNGLE_LOG: logRecipes({
    seed: 0x1a9e,
    bark: [112, 94, 56],
    bark_stripe: [78, 64, 38],
    bark_flecks: [
      { chance: 0.05, color: [96, 142, 66] }, // moss
      { chance: 0.02, color: [144, 120, 74] },
    ],
    grain: [194, 156, 106],
    ring: [144, 110, 68],
  }),
  // The cherry: glossy dark bark banded with pale lenticels, rosy heartwood.
  CHERRY_LOG: logRecipes({
    seed: 0xc4e1,
    bark: [104, 66, 62],
    bark_stripe: [74, 46, 44],
    bark_flecks: [{ chance: 0.05, color: [172, 138, 126] }],
    grain: [234, 184, 170],
    ring: [186, 126, 118],
  }),
  // The dead log: bleached grey bark, dry grey wood, faint rings.
  DEAD_LOG: logRecipes({
    seed: 0xdead,
    bark: [128, 122, 116],
    bark_stripe: [92, 86, 80],
    bark_flecks: [{ chance: 0.04, color: [158, 152, 144] }],
    grain: [190, 182, 170],
    ring: [144, 136, 126],
  }),
  // The birch: papery white bark scored with black, pale cream wood.
  BIRCH_LOG: logRecipes({
    seed: 0xb1c3,
    bark: [234, 230, 220],
    bark_stripe: [200, 194, 184],
    bark_flecks: [
      { chance: 0.09, color: [70, 64, 62] }, // the dark scores
      { chance: 0.03, color: [170, 162, 152] },
    ],
    grain: [238, 224, 192],
    ring: [198, 178, 140],
  }),
  // The maple: furrowed grey-brown bark around warm, honey-coloured wood.
  MAPLE_LOG: logRecipes({
    seed: 0x3a91,
    bark: [120, 102, 86],
    bark_stripe: [86, 72, 60],
    bark_flecks: [{ chance: 0.04, color: [152, 136, 118] }],
    grain: [228, 186, 128],
    ring: [178, 132, 82],
  }),
  // The aspen: smooth greenish-white bark marked with dark knots like
  // eyes, pale wood.
  ASPEN_LOG: logRecipes({
    seed: 0xa59e,
    bark: [224, 228, 208],
    bark_stripe: [190, 198, 174],
    bark_flecks: [
      { chance: 0.05, color: [78, 72, 66] }, // the dark knots
      { chance: 0.03, color: [168, 178, 154] },
    ],
    grain: [238, 228, 198],
    ring: [198, 182, 142],
  }),
};
