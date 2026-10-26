// crafting-station-face-textures.ts
//
// The crafting stations' faces (see the common package's
// crafting-station-block-types.ts): a wood recipe as the ground, with the
// furniture drawn over it as a palette sprite — what the noise layers
// cannot draw. The workbench: oak boards, its thick worktop's edge along
// the top of every side, legs at the corners, a saw and a hammer hanging
// on the back panel over a drawer; on top, a scarred worktop with a saw
// and a hammer lying on it. The alchemy table: dark-stained boards, open
// shelves of corked jars in every colour above a cabinet; on top, two
// round flasks, a copper alembic, a mortar and pestle and a scatter of
// herbs. Underneath, both are plain boards. Pure, like the other recipes;
// block-face-textures.ts draws these instead of its plain recipes.

import type { CraftingStationBlockType } from "@lorahworld/common/Blocks";
import {
  renderSurfaceTexture,
  type IPixelImage,
  type ISurfaceTextureRecipe,
} from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

/** The faces a station draws (the cube's face groups). */
export type CraftingStationFace = "side" | "top" | "bottom";

/** One face: a wood recipe, and the furniture drawn over it (`.` lets the wood show). */
export interface IPaintedBlockFace {
  readonly recipe: ISurfaceTextureRecipe;
  readonly overlay?: readonly string[];
  readonly palette?: SpritePalette;
}

const OAK_BOARDS: ISurfaceTextureRecipe = {
  seed: 0xbe9c,
  base: [168, 124, 76],
  contrast: 0.1,
  strata: { color: [118, 82, 46], period: 4 },
  flecks: [
    { chance: 0.05, color: [190, 146, 96] },
    { chance: 0.04, color: [134, 96, 58] },
  ],
};

/** The worktop: paler boards, scored and nicked by years of work. */
const OAK_WORKTOP: ISurfaceTextureRecipe = {
  seed: 0xbe9d,
  base: [186, 144, 92],
  contrast: 0.1,
  strata: { color: [140, 102, 60], period: 5 },
  cracks: { color: [128, 90, 52], width: 0.03 },
  flecks: [{ chance: 0.05, color: [206, 168, 116] }],
};

const STAINED_BOARDS: ISurfaceTextureRecipe = {
  seed: 0xa1c4,
  base: [92, 60, 44],
  contrast: 0.1,
  strata: { color: [62, 40, 30], period: 4 },
  flecks: [
    { chance: 0.05, color: [112, 76, 56] },
    { chance: 0.04, color: [70, 46, 34] },
  ],
};

const STAINED_TOP: ISurfaceTextureRecipe = {
  seed: 0xa1c5,
  base: [104, 70, 52],
  contrast: 0.08,
  strata: { color: [74, 48, 36], period: 5 },
  flecks: [
    { chance: 0.04, color: [126, 90, 66] },
    { chance: 0.03, color: [80, 120, 70] }, // a spill of something green
  ],
};

const WORKBENCH_PALETTE: SpritePalette = {
  e: [204, 160, 104, 255], // the worktop's edge
  E: [96, 64, 34, 255], // its shadow, and the top's frame
  l: [124, 84, 44, 255], // a leg
  L: [92, 60, 30, 255], // a leg's shaded side
  h: [120, 70, 34, 255], // a tool's handle
  g: [62, 38, 18, 255], // the saw handle's grip hole
  b: [186, 190, 196, 255], // the saw blade
  t: [104, 108, 116, 255], // its teeth
  m: [112, 116, 124, 255], // the hammer's head
  M: [80, 84, 92, 255], // its face, shaded
  w: [146, 98, 54, 255], // the hammer's handle
  D: [98, 66, 36, 255], // the drawer's frame
  d: [180, 134, 82, 255], // its front
  k: [222, 182, 74, 255], // the brass pull
  s: [70, 46, 24, 255], // the shadow at the foot
};

/** A workbench side: the worktop edge, legs, tools on the back panel, a drawer. */
const WORKBENCH_SIDE: readonly string[] = [
  "eeeeeeeeeeeeeeee",
  "EEEEEEEEEEEEEEEE",
  "lL............Ll",
  "lL.hhh..mmmmm.Ll",
  "lL.hgh..mMMMm.Ll",
  "lL.bbb....w...Ll",
  "lL.bbt....w...Ll",
  "lL.bbt....w...Ll",
  "lL.bbt....w...Ll",
  "lL..b.........Ll",
  "lLDDDDDDDDDDDDLl",
  "lLDddddkkddddDLl",
  "lLDddddddddddDLl",
  "lLDDDDDDDDDDDDLl",
  "lL............Ll",
  "lLssssssssssssLl",
];

/** The workbench's top: a framed worktop with a saw and a hammer lying on it. */
const WORKBENCH_TOP: readonly string[] = [
  "EEEEEEEEEEEEEEEE",
  "E..............E",
  "E.hh...........E",
  "Ehhhbbbbbbbbb..E",
  "Ehghbbbbbbbbbb.E",
  "Ehhhtbtbtbtbtb.E",
  "E..............E",
  "E..............E",
  "E..............E",
  "E..mm..........E",
  "E..mMwwwwwwww..E",
  "E..mMwwwwwwww..E",
  "E..mm..........E",
  "E..............E",
  "E..............E",
  "EEEEEEEEEEEEEEEE",
];

const ALCHEMY_PALETTE: SpritePalette = {
  t: [132, 92, 66, 255], // the top's lip
  T: [44, 28, 20, 255], // the trim under it
  p: [70, 46, 32, 255], // a post
  P: [52, 34, 24, 255], // a post's shaded side
  s: [124, 86, 60, 255], // a shelf
  c: [184, 144, 92, 255], // a cork
  r: [212, 52, 62, 255], // a red jar
  R: [136, 26, 36, 255],
  g: [78, 182, 88, 255], // a green jar
  G: [42, 114, 54, 255],
  b: [70, 112, 226, 255], // a blue jar
  B: [36, 60, 146, 255],
  v: [160, 90, 210, 255], // a violet flask
  V: [98, 50, 144, 255],
  y: [234, 176, 56, 255], // an amber jar
  Y: [168, 110, 26, 255],
  w: [236, 236, 224, 255], // a milk-white bottle
  W: [182, 182, 170, 255],
  D: [50, 32, 22, 255], // the cabinet's frame
  d: [104, 70, 50, 255], // its doors
  k: [214, 172, 82, 255], // a door's brass knob
  o: [198, 116, 60, 255], // the alembic's copper
  O: [138, 74, 36, 255], // copper in shadow
  q: [234, 170, 110, 255], // a glint on the copper
  x: [150, 150, 146, 255], // the mortar's stone
  X: [96, 96, 92, 255], // its hollow
  n: [196, 186, 168, 255], // the pestle
  h: [96, 150, 70, 255], // dried herbs
  H: [64, 104, 44, 255],
  e: [230, 244, 250, 255], // a glint on the glass
};

/** An alchemy table side: shelves of corked jars over a cabinet. */
const ALCHEMY_SIDE: readonly string[] = [
  "tttttttttttttttt",
  "TTTTTTTTTTTTTTTT",
  "pP............Pp",
  "pP.cc..cc..cc.Pp",
  "pP.rr..gg..bb.Pp",
  "pP.RR..GG..BB.Pp",
  "pPssssssssssssPp",
  "pP............Pp",
  "pP..c...cc..c.Pp",
  "pP.vvv.yyyy.w.Pp",
  "pP.vVv.yYYy.w.Pp",
  "pP.VVV.YYYY.W.Pp",
  "pPssssssssssssPp",
  "pPDDDDDDDDDDDDPp",
  "pPDdddkDDkdddDPp",
  "pPDDDDDDDDDDDDPp",
];

/** The alchemy table's top: flasks, an alembic, a mortar and pestle, herbs. */
const ALCHEMY_TOP: readonly string[] = [
  "TTTTTTTTTTTTTTTT",
  "T.........ooo..T",
  "T..rr....oqooo.T",
  "T.rerr...ooooO.T",
  "T.rrrr...OoooO.T",
  "T..rr.....OOO..T",
  "T.......oo.....T",
  "T..bb..oo......T",
  "T.bebb.........T",
  "T.bbbb...xxxx..T",
  "T..bb...xXXXnn.T",
  "T.......xXXnnx.T",
  "T..hH....xxxx..T",
  "T.HhhH.........T",
  "T...hH.........T",
  "TTTTTTTTTTTTTTTT",
];

/** Every station's faces. */
export const CRAFTING_STATION_FACES: Readonly<
  Record<CraftingStationBlockType, Readonly<Record<CraftingStationFace, IPaintedBlockFace>>>
> = {
  WORKBENCH: {
    side: { recipe: OAK_BOARDS, overlay: WORKBENCH_SIDE, palette: WORKBENCH_PALETTE },
    top: { recipe: OAK_WORKTOP, overlay: WORKBENCH_TOP, palette: WORKBENCH_PALETTE },
    bottom: { recipe: OAK_BOARDS },
  },
  ALCHEMY_TABLE: {
    side: { recipe: STAINED_BOARDS, overlay: ALCHEMY_SIDE, palette: ALCHEMY_PALETTE },
    top: { recipe: STAINED_TOP, overlay: ALCHEMY_TOP, palette: ALCHEMY_PALETTE },
    bottom: { recipe: STAINED_BOARDS },
  },
};

/** Whether a block type is drawn from painted faces (a crafting station). */
export function isPaintedBlockType(block_type: string): block_type is CraftingStationBlockType {
  return block_type in CRAFTING_STATION_FACES;
}

/**
 * Lays an image over another of the same size: every opaque pixel of
 * `overlay` replaces the one beneath it. Returns a new image.
 */
export function compositePixelImage(base: IPixelImage, overlay: IPixelImage): IPixelImage {
  if (base.width !== overlay.width || base.height !== overlay.height) {
    throw new Error(
      `Cannot lay a ${overlay.width}×${overlay.height} image over a ${base.width}×${base.height} one`,
    );
  }
  const data = new Uint8ClampedArray(base.data);
  for (let i = 0; i < data.length; i += 4) {
    if (overlay.data[i + 3]! > 0) {
      data[i] = overlay.data[i]!;
      data[i + 1] = overlay.data[i + 1]!;
      data[i + 2] = overlay.data[i + 2]!;
      data[i + 3] = 255;
    }
  }
  return { width: base.width, height: base.height, data };
}

/** One painted face at `size` pixels (the overlay is drawn at that size too). */
export function renderPaintedBlockFace(face: IPaintedBlockFace, size: number): IPixelImage {
  const ground: IPixelImage = renderSurfaceTexture(face.recipe, size);
  if (!face.overlay || !face.palette) {
    return ground;
  }
  return compositePixelImage(ground, rasterizeSprite(face.overlay, face.palette));
}
