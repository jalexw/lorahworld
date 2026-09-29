// shared.ts
//
// What every flower sprite shares: the stem and leaf greens, the shape of a
// sprite definition (one or more named looks), and the two ways a flower is
// registered — a single look, or one drawing per named look.

import type { IPixelImage } from "../pixel-textures";
import type { SpritePalette } from "../sprite-raster";

/** Stem and leaf greens every flower shares. */
export const STEM_PALETTE: SpritePalette = {
  s: [58, 132, 44, 255],
  G: [96, 190, 66, 255],
};

export interface IFlowerSpriteDefinition {
  /** The named looks of the flower, in variant-index order. */
  readonly variants: readonly string[];
  /** Draws the look at `variant_index` (out-of-range indices draw the first). */
  readonly render: (variant_index: number) => IPixelImage;
}

/** A flower with a single look. */
export function singleLook(render: () => IPixelImage): IFlowerSpriteDefinition {
  return { variants: ["default"], render };
}

/** A flower drawn once per named look. */
export function looks<V extends string>(
  variants: readonly V[],
  render: (variant: V) => IPixelImage,
): IFlowerSpriteDefinition {
  return {
    variants,
    render: (variant_index) => render(variants[variant_index] ?? variants[0]!),
  };
}
