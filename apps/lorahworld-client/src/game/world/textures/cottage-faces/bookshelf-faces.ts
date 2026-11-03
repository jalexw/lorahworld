// bookshelf-faces.ts
//
// The bookshelf's faces: an oak frame round two shelves crammed with books
// in soft colours — rose, sky, butter, sage, lavender, cream and old
// leather, a gold band on a couple of spines — a candle on the top shelf
// and a little potted fern on the lower one; on top, framed boards with two
// books lying on them and a candle; underneath, plain boards.

import type { ISurfaceTextureRecipe } from "../pixel-textures";
import type { SpritePalette } from "../sprite-raster";
import type { IPaintedBlockFace, PaintedBlockFace } from "../painted-block-face";

const SHELF_BOARDS: ISurfaceTextureRecipe = {
  seed: 0xb00c,
  base: [176, 128, 82],
  contrast: 0.08,
  strata: { color: [138, 96, 60], period: 4 },
  flecks: [
    { chance: 0.05, color: [198, 152, 104] },
    { chance: 0.04, color: [150, 106, 66] },
  ],
};

const BOOKSHELF_PALETTE: SpritePalette = {
  F: [132, 92, 58, 255], // the oak frame
  d: [92, 62, 42, 255], // the back panel in shadow
  s: [168, 122, 78, 255], // a shelf board
  r: [236, 128, 140, 255], // a rose book, and its shaded side
  R: [196, 92, 108, 255],
  b: [128, 178, 228, 255], // sky
  B: [92, 136, 196, 255],
  y: [246, 210, 110, 255], // butter
  Y: [212, 170, 72, 255],
  g: [140, 190, 120, 255], // sage
  G: [100, 150, 88, 255],
  p: [186, 152, 224, 255], // lavender
  P: [146, 112, 190, 255],
  w: [244, 236, 214, 255], // cream
  W: [210, 198, 172, 255],
  n: [164, 102, 64, 255], // old leather
  N: [128, 76, 46, 255],
  k: [255, 214, 110, 255], // a gold band on a spine
  c: [250, 244, 226, 255], // the candle's wax
  f: [255, 196, 90, 255], // its flame
  l: [110, 176, 90, 255], // the fern's fronds
  o: [214, 128, 92, 255], // its pot
  O: [180, 98, 70, 255],
};

/** A side: two shelves of books, a candle and a potted fern among them. */
const BOOKSHELF_SIDE: readonly string[] = [
  "FFFFFFFFFFFFFFFF",
  "FddddddddddddddF",
  "FrRddyYdgGdddwWF",
  "FrRbByYdgGfpPwWF",
  "FkkbByYdgGcpPwWF",
  "FrRbByYdgGcpPwWF",
  "FrRbByYdgGcpPwWF",
  "FssssssssssssssF",
  "FddddddddddddddF",
  "FgGddrRddbBddnNF",
  "FgGyYrRllbBpPnNF",
  "FgGyYrRllbBpPkkF",
  "FgGyYrRoObBpPnNF",
  "FgGyYrRoObBpPnNF",
  "FssssssssssssssF",
  "FFFFFFFFFFFFFFFF",
];

/** The top: framed boards with two books lying on them and a candle. */
const BOOKSHELF_TOP: readonly string[] = [
  "FFFFFFFFFFFFFFFF",
  "F..............F",
  "F..............F",
  "F..BbbbbbbbW...F",
  "F..BbbbbbbbW...F",
  "F..BbbbbbbbW...F",
  "F...RrrrrrrrW..F",
  "F...RrrrrrrrW..F",
  "F...RrrrrrrrW..F",
  "F..............F",
  "F.........cc...F",
  "F.........cc...F",
  "F........WWWW..F",
  "F..............F",
  "F..............F",
  "FFFFFFFFFFFFFFFF",
];

export const BOOKSHELF_FACES: Readonly<Record<PaintedBlockFace, IPaintedBlockFace>> = {
  side: { recipe: SHELF_BOARDS, overlay: BOOKSHELF_SIDE, palette: BOOKSHELF_PALETTE },
  top: { recipe: SHELF_BOARDS, overlay: BOOKSHELF_TOP, palette: BOOKSHELF_PALETTE },
  bottom: { recipe: SHELF_BOARDS },
};
