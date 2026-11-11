// fortress-face-textures.ts
//
// The castle blocks' faces (see the common package's
// fortress-block-types.ts). A plain recipe, the same on every face: mossy
// stone bricks — the stone bricks' courses with moss filling the joints and
// clumped over the faces. Painted ones (painted-block-face.ts): cracked
// stone bricks — the same bricks, greyer and older, split by hand-drawn
// cracks zigzagging across the courses and chipped at a corner (the noise's
// cracks blur into smudges at this size) —, chiseled stone bricks — pale dressed stone with
// a recessed square panel carved with a rosette on its sides, the panel's
// frame alone on top — and the arrow slit — stone bricks pierced by a
// long, narrow loophole — a short sighting slot across it, a round oillet
// at its foot — dark inside its dressed lip, on every side (it
// goes right through), plain bricks on top and dressed stone beneath. The shapes (the
// portcullis, the banner, the armour, the rack, the ivy) are drawn in
// `blocks/fortress/`.

import type { FortressBlockType } from "@lorahworld/common/Blocks";
import type { ISurfaceTextureRecipe } from "./pixel-textures";
import type { ISurfaceMotif } from "./pixel-textures/surface-motifs";
import type { IPaintedBlockFace, PaintedBlockFace } from "./painted-block-face";
import type { SpritePalette } from "./sprite-raster";
import { MASONRY_FACE_TEXTURE_RECIPES } from "./masonry-face-textures";

/** A clump of moss: a cushion lit on top, darker at its foot. */
export const MOSS_CLUMP: readonly string[] = [".cc.", "cccc", "aaa."];

const MOSS_MOTIF: ISurfaceMotif = {
  shape: MOSS_CLUMP,
  color: [108, 152, 72],
  accent: [74, 112, 54],
  cell: 8,
  chance: 0.55,
};

/** The castle cubes drawn from one plain recipe on every face. */
export const FORTRESS_FACE_TEXTURE_RECIPES: Partial<Record<FortressBlockType, ISurfaceTextureRecipe>> = {
  // Mossy stone bricks: moss in the joints and clumped over the faces
  MOSSY_STONE_BRICKS: {
    seed: 0x0b41,
    base: [140, 142, 136],
    contrast: 0.08,
    flecks: [
      { chance: 0.07, color: [98, 140, 68] }, // moss on the faces
      { chance: 0.04, color: [132, 174, 88] }, // sunlit moss
      { chance: 0.04, color: [116, 114, 118] }, // pits in the stone
    ],
    bricks: { mortar: [90, 122, 68], course: 4, length: 8, shade: 0.08 },
    motifs: [MOSS_MOTIF],
  },
};

/** Pale dressed stone, smooth, for the carving. */
const DRESSED_STONE_RECIPE: ISurfaceTextureRecipe = {
  seed: 0xc415,
  base: [170, 166, 162],
  contrast: 0.05,
  flecks: [
    { chance: 0.05, color: [190, 186, 182] },
    { chance: 0.04, color: [146, 142, 142] },
  ],
};

const CARVING_PALETTE: SpritePalette = {
  L: [200, 196, 190, 255], // an edge catching the light
  S: [126, 122, 124, 255], // an edge in shadow
  D: [104, 100, 104, 255], // the carved groove round the panel
  R: [214, 210, 202, 255], // a petal of the rosette, lit
  r: [112, 108, 110, 255], // a petal's shadowed side
  C: [92, 88, 92, 255], // the rosette's boss, deep-cut
};

/** The rosette: four petals round a boss, lit from the upper left. */
const ROSETTE: readonly string[] = [
  "...RR...",
  "..RRRr..",
  ".R.RR.R.",
  "RRRCCRRr",
  "RRrCCrrr",
  ".r.rr.r.",
  "..Rrrr..",
  "...rr...",
];

/** The chiseled block's face: its frame, the panel's groove, and (on the sides) the rosette. */
export function chiseledOverlay(rosette: boolean): string[] {
  const rows: string[] = [];
  for (let y = 0; y < 16; y++) {
    let row = "";
    for (let x = 0; x < 16; x++) {
      if (y === 15 || x === 15) {
        row += "S";
      } else if (y === 0 || x === 0) {
        row += "L";
      } else if ((y === 2 && x >= 2 && x <= 13) || (x === 2 && y >= 2 && y <= 13)) {
        row += "D"; // the groove's shadowed upper and left sides
      } else if ((y === 13 && x >= 3 && x <= 13) || (x === 13 && y >= 3 && y <= 13)) {
        row += "L"; // its lit lower and right sides
      } else if (rosette && y >= 4 && y < 12 && x >= 4 && x < 12) {
        row += ROSETTE[y - 4]![x - 4]!;
      } else {
        row += ".";
      }
    }
    rows.push(row);
  }
  return rows;
}

const SLIT_PALETTE: SpritePalette = {
  K: [30, 26, 30, 255], // the dark inside the loophole
  k: [52, 46, 50, 255], // its splayed reveal, a little lighter
  l: [182, 178, 172, 255], // the dressed lip, lit
  s: [104, 100, 104, 255], // the dressed lip, in shadow
};

/**
 * A long, narrow loophole through the bricks, crossed a third of the way
 * down by a short sighting slot, its foot opened into a round oillet.
 */
export const ARROW_SLIT_OVERLAY: readonly string[] = [
  ".......ll.......",
  "......lKKs......",
  "......lkKs......",
  "......lkKs......",
  ".....llkKss.....",
  ".....lKKKKs.....",
  ".....sskKss.....",
  "......lkKs......",
  "......lkKs......",
  "......lkKs......",
  "......lkKs......",
  "......lkKs......",
  ".....lkKKKs.....",
  ".....lKKKKs.....",
  "......sKKs......",
  ".......ss.......",
];

const STONE_BRICKS_RECIPE: ISurfaceTextureRecipe = MASONRY_FACE_TEXTURE_RECIPES.STONE_BRICKS!;

/** Older, greyer stone bricks, chipped and pitted, for the cracks to run through. */
const OLD_STONE_BRICKS_RECIPE: ISurfaceTextureRecipe = {
  seed: 0xc4ac,
  base: [136, 132, 136],
  contrast: 0.09,
  flecks: [
    { chance: 0.05, color: [162, 158, 160] }, // pale grains
    { chance: 0.07, color: [108, 104, 110] }, // chips and pits
  ],
  bricks: { mortar: [180, 174, 164], course: 4, length: 8, shade: 0.11 },
};

const CRACK_PALETTE: SpritePalette = {
  k: [58, 54, 60, 255], // the crack
  c: [100, 96, 102, 255], // its crumbling edge
  h: [84, 80, 86, 255], // a chip knocked out of a brick's corner
};

/** Cracks zigzagging across the courses, one branching, and a chipped corner. */
export const CRACKED_BRICKS_OVERLAY: readonly string[] = [
  "................",
  "..kc............",
  "...k........ck..",
  "...ck.......k...",
  "....k......kc...",
  "....ckk.....k...",
  ".......k....ck..",
  ".......kc.....hh",
  "..k.....k.....hh",
  "...kc...k.......",
  "....k....k......",
  "....ck...kc.....",
  "......k...k.....",
  "......k....k....",
  ".hh.........k...",
  ".h..............",
];

/** The painted castle blocks' faces. */
export const FORTRESS_PAINTED_FACES: Partial<
  Record<FortressBlockType, Readonly<Record<PaintedBlockFace, IPaintedBlockFace>>>
> = {
  CHISELED_STONE_BRICKS: {
    side: { recipe: DRESSED_STONE_RECIPE, overlay: chiseledOverlay(true), palette: CARVING_PALETTE },
    top: { recipe: DRESSED_STONE_RECIPE, overlay: chiseledOverlay(false), palette: CARVING_PALETTE },
    bottom: { recipe: DRESSED_STONE_RECIPE },
  },
  CRACKED_STONE_BRICKS: {
    side: { recipe: OLD_STONE_BRICKS_RECIPE, overlay: CRACKED_BRICKS_OVERLAY, palette: CRACK_PALETTE },
    // On top, the cracks run the other way
    top: {
      recipe: OLD_STONE_BRICKS_RECIPE,
      overlay: CRACKED_BRICKS_OVERLAY.map((row: string): string => [...row].reverse().join("")),
      palette: CRACK_PALETTE,
    },
    bottom: { recipe: OLD_STONE_BRICKS_RECIPE },
  },
  ARROW_SLIT: {
    side: { recipe: STONE_BRICKS_RECIPE, overlay: ARROW_SLIT_OVERLAY, palette: SLIT_PALETTE },
    top: { recipe: STONE_BRICKS_RECIPE },
    // Underneath, the dressed stone of the slit's lintel
    bottom: { recipe: DRESSED_STONE_RECIPE },
  },
};
