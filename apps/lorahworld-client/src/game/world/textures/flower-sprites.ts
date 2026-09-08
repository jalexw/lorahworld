// flower-sprites.ts
//
// The crossed-plane sprites of every flower block type, one 16×16 pixel
// image per *look*: a flower with several looks (the wildflower's petal
// colours, the tulip's) is drawn once per look and the block renderer picks
// a look per cell (see blocks/block-instance-placement.ts). Keyed by the
// common package's FLOWER_BLOCK_TYPES so a flower without a sprite is a type
// error; the item icons under public/items are rendered from these same
// recipes by scripts/render-item-icons.ts.

import type { FlowerBlockType } from "@lorahworld/common/Blocks";
import type { IPixelImage, RGBA } from "./pixel-textures";
import { rasterizeSprite, shadeRGBA, type SpritePalette } from "./sprite-raster";

/** Stem and leaf greens every flower shares. */
const STEM_PALETTE: SpritePalette = {
  s: [58, 132, 44, 255],
  G: [96, 190, 66, 255],
};

export interface IFlowerSpriteDefinition {
  /** The named looks of the flower, in variant-index order. */
  readonly variants: readonly string[];
  /** Draws the look at `variant_index` (out-of-range indices draw the first). */
  readonly render: (variant_index: number) => IPixelImage;
}

// --- Wildflower: a wobbly stem with two leaves and a five-petal head -------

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

// --- Rose: layered red petals, a thorny stem ------------------------------

const ROSE_SPRITE: readonly string[] = [
  "................",
  "......hRR.......",
  ".....hRRrR......",
  ".....RRrRRR.....",
  ".....RrRrRR.....",
  "......RRRr......",
  ".......rr.......",
  ".......s........",
  "......Gs........",
  ".....GGst.......",
  ".......sG.......",
  "......tsGG......",
  ".......s........",
  ".......s........",
  ".......s........",
  "................",
];

export function renderRoseSprite(): IPixelImage {
  return rasterizeSprite(ROSE_SPRITE, {
    ...STEM_PALETTE,
    R: [190, 24, 48, 255],
    r: [130, 12, 36, 255],
    h: [232, 78, 96, 255],
    t: [40, 90, 30, 255],
  });
}

// --- Tulip: a cup-shaped bloom on a straight stalk, in several colours -----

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

// --- Sunflower: a broad golden head packed with dark seeds -----------------

const SUNFLOWER_SPRITE: readonly string[] = [
  ".....yYyYy......",
  "....YycccyY.....",
  "....ycCCCcy.....",
  "....ycCcCcy.....",
  "....ycCCCcy.....",
  "....YycccyY.....",
  ".....yYyYy......",
  ".......s........",
  ".......s........",
  "....GGGs........",
  "...GGGGs........",
  ".......sGGGG....",
  ".......sGGG.....",
  ".......s........",
  ".......s........",
  "................",
];

export function renderSunflowerSprite(): IPixelImage {
  return rasterizeSprite(SUNFLOWER_SPRITE, {
    ...STEM_PALETTE,
    y: [244, 196, 40, 255],
    Y: [252, 222, 90, 255],
    c: [80, 50, 20, 255],
    C: [112, 72, 30, 255],
  });
}

// --- Daisies: a little cluster of white heads with yellow hearts -----------

const DAISY_SPRITE: readonly string[] = [
  "................",
  "................",
  "...www....www...",
  "..wwyww..wwyww..",
  "...www....www...",
  "....s......s....",
  "....s..www.s....",
  "....s.wwyww.s...",
  ".....s.www.s....",
  ".....s..s..s....",
  "......s.s.s.....",
  ".......sss......",
  "........s.......",
  "......GGs.G.....",
  "........sGG.....",
  "................",
];

export function renderDaisySprite(): IPixelImage {
  return rasterizeSprite(DAISY_SPRITE, {
    ...STEM_PALETTE,
    w: [240, 240, 232, 255],
    y: [244, 206, 62, 255],
  });
}

// --- Bluebell: an arching stem of drooping bells ---------------------------

const BLUEBELL_SPRITE: readonly string[] = [
  "................",
  "..........sss...",
  ".........s...s..",
  "........s.....s.",
  ".......s..b...b.",
  "......s..bBb.bBb",
  "......s..bbb.bbb",
  "......s..b.b.b.b",
  ".....bs.........",
  "....bBbs........",
  "....bbb.s.......",
  "....b.b.s.......",
  "...G....s..G....",
  "...GG...s.GG....",
  "....GG..s.G.....",
  "........s.......",
];

export function renderBluebellSprite(): IPixelImage {
  return rasterizeSprite(BLUEBELL_SPRITE, {
    ...STEM_PALETTE,
    b: [88, 100, 210, 255],
    B: [134, 152, 236, 255],
  });
}

// --- The registry ---------------------------------------------------------

/** A flower with a single look. */
function singleLook(render: () => IPixelImage): IFlowerSpriteDefinition {
  return { variants: ["default"], render };
}

/** A flower drawn once per named look. */
function looks<V extends string>(
  variants: readonly V[],
  render: (variant: V) => IPixelImage,
): IFlowerSpriteDefinition {
  return {
    variants,
    render: (variant_index) => render(variants[variant_index] ?? variants[0]!),
  };
}

export const FLOWER_SPRITES: Record<FlowerBlockType, IFlowerSpriteDefinition> = {
  FLOWER: looks(FLOWER_VARIANTS, renderFlowerSprite),
  ROSE: singleLook(renderRoseSprite),
  TULIP: looks(TULIP_VARIANTS, renderTulipSprite),
  SUNFLOWER: singleLook(renderSunflowerSprite),
  DAISY: singleLook(renderDaisySprite),
  BLUEBELL: singleLook(renderBluebellSprite),
};

/** How many looks a flower block type is drawn with. */
export function getFlowerBlockVariantCount(block_type: FlowerBlockType): number {
  return FLOWER_SPRITES[block_type].variants.length;
}

/** The sprite of one look of a flower block type. */
export function renderFlowerBlockSprite(
  block_type: FlowerBlockType,
  variant_index: number = 0,
): IPixelImage {
  return FLOWER_SPRITES[block_type].render(variant_index);
}
