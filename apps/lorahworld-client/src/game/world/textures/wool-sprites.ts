// wool-sprites.ts
//
// The hotbar icons of the shepherd's kit and what wool makes (see
// @lorahworld/common/Inventory's wool-item-types and dye-item-types): a
// fluffy tuft of wool — a cloud of puffs lit from the upper left, in the
// white fleece's own creams (the sheep's palette) —, the shears — two
// pale knapped-stone blades lashed to a bent-wood spring —, the bed —
// an oak bed seen from the side, a cream pillow at its head and a red
// blanket turned down —, and the dyes: ONE linen pouch recipe, tied at
// the neck and spilling a heap of powder, filled with each dye's colour
// (`DYES[…].color`, shaded lighter and darker) the way the potions fill
// one flask. Rendered into public/items by `scripts/render-item-icons.ts`;
// the held models (`game/items/wool/`) are painted from the same palettes.

import { listDyeDefinitions } from "@lorahworld/common/Dyes";
import type { DyeItemTypeId } from "@lorahworld/common/Inventory";
import type { IPixelImage, RGBA } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";
import { hexToRGBA } from "./potion-sprites";

const SIZE = 16;

/** The tuft's puffs: centre and radius, in pixels. */
export const WOOL_PUFFS: readonly { x: number; y: number; r: number }[] = [
  { x: 4.6, y: 8.4, r: 2.9 },
  { x: 7.8, y: 5.4, r: 3.0 },
  { x: 11.2, y: 6.6, r: 2.8 },
  { x: 12.0, y: 10.4, r: 2.5 },
  { x: 8.3, y: 10.2, r: 3.3 },
  { x: 4.4, y: 11.8, r: 2.2 },
];

function insideTuft(x: number, y: number): boolean {
  return WOOL_PUFFS.some((puff) => Math.hypot(x + 0.5 - puff.x, y + 0.5 - puff.y) <= puff.r);
}

/**
 * The tuft as palette rows: each pixel shaded by the puff it lies deepest
 * in, lit from the upper left — so where one puff's lit side meets the next
 * one's shaded side a soft crease shows the puffs apart — with a warm grey
 * rim round the outside and a loose strand trailing off below.
 */
export function woolSpriteRows(): string[] {
  const rows: string[] = [];
  for (let y = 0; y < SIZE; y++) {
    let row = "";
    for (let x = 0; x < SIZE; x++) {
      row += woolPixel(x, y);
    }
    rows.push(row);
  }
  return rows;
}

/** The trailing strand of yarn, below and to the right of the tuft. */
const WOOL_STRAND: ReadonlySet<string> = new Set(["12,12", "12,13", "13,14", "14,14"]);

function woolPixel(x: number, y: number): string {
  if (!insideTuft(x, y)) {
    return WOOL_STRAND.has(`${x},${y}`) ? "s" : ".";
  }
  // The rim: a pixel with any side open to the air
  const rim: boolean =
    !insideTuft(x - 1, y) || !insideTuft(x + 1, y) || !insideTuft(x, y - 1) || !insideTuft(x, y + 1);
  let deepest = WOOL_PUFFS[0]!;
  let depth = -Infinity;
  for (const puff of WOOL_PUFFS) {
    const d: number = puff.r - Math.hypot(x + 0.5 - puff.x, y + 0.5 - puff.y);
    if (d > depth) {
      depth = d;
      deepest = puff;
    }
  }
  const lit: number = (-(x + 0.5 - deepest.x) * 0.6 - (y + 0.5 - deepest.y) * 0.8) / deepest.r;
  if (rim) {
    return lit > 0.2 ? "r" : "o";
  }
  if (lit > 0.4) return "h";
  if (lit > -0.15) return "w";
  if (lit > -0.55) return "W";
  return "d";
}

/** The white fleece's creams (the sheep's `wool` / `woolShade`), and the rim. */
export const WOOL_SPRITE_PALETTE: SpritePalette = {
  h: [253, 251, 246, 255], // a puff catching the light
  w: [241, 237, 228, 255], // the fleece (#f1ede4)
  W: [216, 208, 192, 255], // ...in shade (#dcd5c7, a touch deeper)
  d: [188, 177, 156, 255], // ...tucked deepest
  r: [222, 214, 199, 255], // the rim on the lit side
  o: [160, 147, 124, 255], // ...and on the shaded side
  s: [206, 196, 178, 255], // a loose strand
};

const SHEARS_SPRITE: readonly string[] = [
  "................",
  "..sS........Ss..",
  "..esS......Sse..",
  "...sSS....SSs...",
  "...esS....Sse...",
  "....sS....Ss....",
  ".....sS..Ss.....",
  ".....kk..kk.....",
  ".....wd..wd.....",
  ".....wd..wd.....",
  ".....wd..wd.....",
  "....wd....wd....",
  "....wd....wd....",
  ".....wd..wd.....",
  "......wwdd......",
  "................",
];

export const SHEARS_SPRITE_PALETTE: SpritePalette = {
  s: [206, 204, 196, 255], // the knapped stone blades
  S: [150, 148, 142, 255], // ...their honed inner edges
  e: [238, 236, 230, 255], // a knapped facet catching the light
  k: [120, 92, 60, 255], // the cord lashing blade to spring
  w: [182, 132, 80, 255], // the bent-wood spring
  d: [134, 92, 52, 255], // ...in shade
};

const BED_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "................",
  ".bb.............",
  ".bBb............",
  ".bBb.ww.........",
  ".bBbwwwW........",
  ".bBbwwWWsrrrrbb.",
  ".bBbmmssrrrrrbB.",
  ".bBbrrrrrrrrrbB.",
  ".bBbRRRRRRRRRbB.",
  ".bBbbbbbbbbbbbB.",
  ".BB..........BB.",
  ".BB..........BB.",
  "................",
];

/** The bed's colours, the same as its block's (oak, cream linen, a red blanket). */
export const BED_SPRITE_PALETTE: SpritePalette = {
  b: [178, 124, 74, 255], // the oak frame
  B: [128, 86, 50, 255], // ...in shade, and its legs
  w: [251, 246, 234, 255], // the pillow
  W: [224, 214, 194, 255], // ...in shade
  s: [244, 240, 230, 255], // the sheet, turned down
  m: [236, 226, 204, 255], // the woollen mattress
  r: [196, 62, 58, 255], // the red blanket
  R: [148, 42, 42, 255], // ...where it drapes over the side
};

const DYE_POUCH_SPRITE: readonly string[] = [
  "................",
  "................",
  "......LLM.......",
  ".....LMMMD......",
  "....pLMMMDP.....",
  "....pppPPPP.....",
  ".....cccCC......",
  ".....pppPP......",
  "....ppppPPP.....",
  "...pppppPPPq....",
  "...ppppPPPPq....",
  "...pppPPPPqq.L..",
  "....pPPPPq..LMM.",
  ".....qqqq..LMMMD",
  "..........LMMMDD",
  "................",
];

/** The linen pouch and its cord, shared by every dye. */
export const DYE_POUCH_SPRITE_PALETTE: SpritePalette = {
  p: [228, 214, 186, 255], // the linen pouch
  P: [196, 178, 146, 255], // ...in shade
  q: [158, 138, 106, 255], // ...under its belly
  c: [150, 106, 64, 255], // the cord tying its neck
  C: [112, 76, 44, 255], // ...in shade
};

/** A colour lightened towards white (`amount` 0..1), alpha untouched. */
function lightenRGBA(color: RGBA, amount: number): RGBA {
  return [
    Math.round(color[0] + (255 - color[0]) * amount),
    Math.round(color[1] + (255 - color[1]) * amount),
    Math.round(color[2] + (255 - color[2]) * amount),
    color[3],
  ];
}

/** A colour darkened (`factor` 0..1 of its brightness kept), alpha untouched. */
function darkenRGBA(color: RGBA, factor: number): RGBA {
  return [
    Math.round(color[0] * factor),
    Math.round(color[1] * factor),
    Math.round(color[2] * factor),
    color[3],
  ];
}

/** A dye pouch's palette: the linen and cord, and the powder in the dye's colour. */
export function dyePouchSpritePalette(color: string): SpritePalette {
  const mid: RGBA = hexToRGBA(color);
  return {
    ...DYE_POUCH_SPRITE_PALETTE,
    L: lightenRGBA(mid, 0.32),
    M: mid,
    D: darkenRGBA(mid, 0.72),
  };
}

export function renderWoolSprite(): IPixelImage {
  return rasterizeSprite(woolSpriteRows(), WOOL_SPRITE_PALETTE);
}

export function renderDyePouchSprite(color: string): IPixelImage {
  return rasterizeSprite(DYE_POUCH_SPRITE, dyePouchSpritePalette(color));
}

/** The dyes' icons, by item type id. */
export const DYE_SPRITES = Object.fromEntries(
  listDyeDefinitions().map((dye) => [dye.item_type_id, (): IPixelImage => renderDyePouchSprite(dye.color)]),
) as Readonly<Record<DyeItemTypeId, () => IPixelImage>>;

/** The wool kit's and the dyes' icons, by item type id. */
export const WOOL_SPRITES = {
  wool: renderWoolSprite,
  shears: (): IPixelImage => rasterizeSprite(SHEARS_SPRITE, SHEARS_SPRITE_PALETTE),
  bed: (): IPixelImage => rasterizeSprite(BED_SPRITE, BED_SPRITE_PALETTE),
  ...DYE_SPRITES,
} as const;
