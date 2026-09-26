// undergrowth-sprites.ts
//
// The crossed-plane sprites of the woodland undergrowth — the fern and the
// mushroom — one 16×16 pixel image per *look*, like the flowers: the
// mushroom grows a red, white-spotted toadstool cap or a plain brown one,
// and the block renderer picks a look per cell (see
// blocks/block-instance-placement.ts). Keyed by the common package's
// UNDERGROWTH_BLOCK_TYPES so a plant without a sprite is a type error; the
// item icons under public/items are rendered from these same recipes by
// scripts/render-item-icons.ts.

import type { UndergrowthBlockType } from "@lorahworld/common/Blocks";
import type { IPixelImage, RGBA } from "./pixel-textures";
import { rasterizeSprite } from "./sprite-raster";

export interface IUndergrowthSpriteDefinition {
  /** The named looks of the plant, in variant-index order. */
  readonly variants: readonly string[];
  /** Draws the look at `variant_index` (out-of-range indices draw the first). */
  readonly render: (variant_index: number) => IPixelImage;
}

// --- Fern: feathery fronds arching out from a dark crown ------------------

const FERN_SPRITE: readonly string[] = [
  "................",
  "................",
  ".......F........",
  "...F...fF...F...",
  "...fF..fd..Ff...",
  "F...fF.fd.Ff...F",
  "fF...fFfdFf...Ff",
  ".fF...ffdf...Ff.",
  "..ffF..fdf..Fff.",
  "...fffFfdfFff...",
  ".F...fffdfff...F",
  ".fFf...fdf...fF.",
  "...fffffdfffff..",
  "......fddf......",
  ".......dd.......",
  "................",
];

export function renderFernSprite(): IPixelImage {
  return rasterizeSprite(FERN_SPRITE, {
    f: [58, 140, 50, 255], // fronds
    F: [98, 178, 72, 255], // sunlit frond tips
    d: [30, 92, 34, 255], // the crown and midribs
  });
}

// --- Mushroom: a big cap and a little one on pale stems -------------------

/** Cap, spots and the shaded rim beneath the cap, per look. */
export const MUSHROOM_CAP_COLORS = {
  red: { cap: [200, 44, 40, 255], spot: [244, 240, 232, 255], rim: [148, 30, 28, 255] },
  brown: { cap: [150, 104, 66, 255], spot: [184, 140, 98, 255], rim: [102, 70, 42, 255] },
} as const satisfies Record<string, { cap: RGBA; spot: RGBA; rim: RGBA }>;

export type MushroomVariant = keyof typeof MUSHROOM_CAP_COLORS;
export const MUSHROOM_VARIANTS = Object.keys(
  MUSHROOM_CAP_COLORS,
) as readonly MushroomVariant[];

// `c` cap, `w` spots, `C` the rim, `s` / `S` the stem and its shading.
const MUSHROOM_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  ".....cccc.......",
  "...ccwcccccc....",
  "..cccccccwccc...",
  ".cwcccccccccwc..",
  ".ccccccwccccccc.",
  ".CCCCCCCCCCCCCC.",
  ".....ssss.......",
  ".....sSss...cc..",
  ".....ssSs..cwcc.",
  ".....ssss..CCCC.",
  "....ssssss..ss..",
  "....ssssss..ss..",
  "................",
];

export function renderMushroomSprite(variant: MushroomVariant): IPixelImage {
  const { cap, spot, rim } = MUSHROOM_CAP_COLORS[variant];
  return rasterizeSprite(MUSHROOM_SPRITE, {
    c: cap,
    w: spot,
    C: rim,
    s: [232, 224, 204, 255],
    S: [196, 186, 164, 255],
  });
}

// --- The registry ---------------------------------------------------------

export const UNDERGROWTH_SPRITES: Record<
  UndergrowthBlockType,
  IUndergrowthSpriteDefinition
> = {
  FERN: { variants: ["default"], render: () => renderFernSprite() },
  MUSHROOM: {
    variants: MUSHROOM_VARIANTS,
    render: (variant_index) =>
      renderMushroomSprite(MUSHROOM_VARIANTS[variant_index] ?? MUSHROOM_VARIANTS[0]!),
  },
};

/** How many looks an undergrowth block type is drawn with. */
export function getUndergrowthBlockVariantCount(
  block_type: UndergrowthBlockType,
): number {
  return UNDERGROWTH_SPRITES[block_type].variants.length;
}

/** The sprite of one look of an undergrowth block type. */
export function renderUndergrowthBlockSprite(
  block_type: UndergrowthBlockType,
  variant_index: number = 0,
): IPixelImage {
  return UNDERGROWTH_SPRITES[block_type].render(variant_index);
}
