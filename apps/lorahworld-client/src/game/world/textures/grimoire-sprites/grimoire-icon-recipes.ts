// grimoire-sprites/grimoire-icon-recipes.ts
//
// Each grimoire's icon: the emblem on its cover, the marks of its wear
// (scorching, salt stains, grit, rime, crackling sparks, scuffed corners)
// and its colours, after the books' descriptions. The held model
// (`game/items/grimoire-palettes.ts`) mirrors these palettes.

import type { GrimoireItemTypeId } from "@lorahworld/common/Inventory";
import type { RGBA } from "../pixel-textures";
import type { SpritePalette } from "../sprite-raster";
import type { GrimoireEmblem } from "./grimoire-icon-parts";

export interface IGrimoireIconRecipe {
  readonly emblem: GrimoireEmblem;
  /** Pixels painted with the book's mark `z`. */
  readonly marks: readonly (readonly [number, number])[];
  readonly palette: SpritePalette;
}

type RGB = readonly [number, number, number];

/** A palette of opaque colours. */
function opaque(colors: Readonly<Record<string, RGB>>): SpritePalette {
  return Object.fromEntries(
    Object.entries(colors).map(([key, [r, g, b]]): [string, RGBA] => [key, [r, g, b, 255]]),
  );
}

export const GRIMOIRE_ICON_RECIPES: Record<GrimoireItemTypeId, IGrimoireIconRecipe> = {
  // Red hide, scorched, a flame on the cover and an iron clasp
  grimoire_hellfire: {
    emblem: "flame",
    marks: [[5, 1], [6, 12], [9, 11], [12, 4], [2, 8]],
    palette: opaque({
      o: [40, 10, 8], b: [150, 34, 26], B: [188, 60, 40], d: [100, 20, 16],
      s: [90, 18, 14], S: [196, 150, 60], P: [226, 206, 160], Q: [150, 110, 70],
      k: [60, 50, 46], K: [110, 100, 92], e: [226, 70, 18], E: [255, 180, 40],
      f: [255, 240, 150], z: [56, 24, 18],
    }),
  },
  // Sea-blue, salt-stained, a whirlpool tooled in white
  grimoire_maelstrom: {
    emblem: "spiral",
    marks: [[11, 3], [4, 11], [10, 10], [5, 2]],
    palette: opaque({
      o: [10, 30, 50], b: [30, 90, 140], B: [60, 130, 180], d: [20, 60, 100],
      s: [16, 50, 86], S: [200, 210, 220], P: [220, 214, 190], Q: [170, 160, 130],
      k: [150, 160, 170], K: [210, 220, 230], e: [210, 240, 255], E: [255, 255, 255],
      f: [150, 215, 255], z: [214, 224, 226],
    }),
  },
  // Pale green and white, a tornado on the cover
  grimoire_waldgose: {
    emblem: "tornado",
    marks: [],
    palette: opaque({
      o: [50, 90, 74], b: [170, 214, 190], B: [214, 240, 224], d: [120, 170, 146],
      s: [95, 150, 125], S: [240, 250, 245], P: [240, 236, 220], Q: [190, 184, 160],
      k: [180, 190, 180], K: [240, 245, 240], e: [60, 130, 110], E: [255, 255, 255],
      f: [95, 179, 154], z: [240, 250, 245],
    }),
  },
  // Slate covers dusted with grit, split by a crack
  grimoire_earthquake: {
    emblem: "crack",
    marks: [[10, 10], [5, 11], [11, 4]],
    palette: opaque({
      o: [30, 32, 36], b: [96, 100, 108], B: [130, 134, 142], d: [66, 70, 78],
      s: [56, 58, 64], S: [140, 120, 90], P: [210, 200, 176], Q: [150, 140, 120],
      k: [120, 100, 70], K: [170, 150, 110], e: [140, 120, 90], E: [170, 174, 182],
      f: [24, 24, 28], z: [150, 140, 120],
    }),
  },
  // Green leather with a pressed white flower and gilt fittings
  grimoire_sanctuary: {
    emblem: "flower",
    marks: [],
    palette: opaque({
      o: [14, 40, 20], b: [46, 120, 60], B: [80, 160, 90], d: [30, 86, 40],
      s: [26, 74, 36], S: [200, 170, 90], P: [236, 228, 200], Q: [180, 170, 140],
      k: [200, 170, 90], K: [240, 220, 150], e: [20, 70, 30], E: [250, 250, 240],
      f: [255, 210, 63], z: [80, 160, 90],
    }),
  },
  // Violet, an eye stamped on the cover
  grimoire_sorganeil: {
    emblem: "eye",
    marks: [],
    palette: opaque({
      o: [26, 14, 46], b: [96, 56, 150], B: [130, 90, 190], d: [66, 36, 110],
      s: [56, 30, 96], S: [210, 190, 240], P: [230, 222, 200], Q: [170, 160, 140],
      k: [180, 170, 200], K: [230, 224, 250], e: [220, 206, 255], E: [255, 255, 255],
      f: [40, 20, 70], z: [130, 90, 190],
    }),
  },
  // White and gold, a radiant star of falling light
  grimoire_catastravia: {
    emblem: "star",
    marks: [],
    palette: opaque({
      o: [120, 90, 30], b: [232, 230, 222], B: [250, 250, 246], d: [196, 192, 180],
      s: [200, 160, 60], S: [240, 210, 110], P: [246, 240, 220], Q: [200, 190, 160],
      k: [214, 176, 80], K: [255, 230, 140], e: [200, 150, 40], E: [240, 200, 90],
      f: [255, 250, 220], z: [240, 210, 110],
    }),
  },
  // Dark, a lightning bolt on the cover and sparks off its crackling clasp
  grimoire_judradjim: {
    emblem: "bolt",
    marks: [[14, 5], [15, 9], [13, 8]],
    palette: opaque({
      o: [8, 6, 14], b: [40, 36, 56], B: [64, 58, 86], d: [26, 22, 38],
      s: [22, 18, 32], S: [120, 110, 150], P: [200, 190, 170], Q: [140, 130, 110],
      k: [150, 130, 220], K: [230, 220, 255], e: [255, 200, 60], E: [255, 250, 200],
      f: [255, 250, 200], z: [200, 180, 255],
    }),
  },
  // Icy blue furred with rime along its top, a snowflake on the cover
  grimoire_blizzard: {
    emblem: "snowflake",
    marks: [[1, 0], [4, 0], [7, 0], [9, 0], [12, 0], [0, 2], [0, 5], [13, 1]],
    palette: opaque({
      o: [24, 56, 90], b: [110, 170, 210], B: [170, 214, 240], d: [70, 124, 170],
      s: [60, 110, 150], S: [230, 245, 255], P: [230, 240, 245], Q: [170, 190, 200],
      k: [200, 220, 235], K: [255, 255, 255], e: [210, 240, 255], E: [255, 255, 255],
      f: [130, 200, 240], z: [255, 255, 255],
    }),
  },
  // Worn brown travelling leather, scuffed corners, a gilt compass
  grimoire_wayfarers_blessing: {
    emblem: "compass",
    marks: [[12, 12], [1, 12], [12, 1], [11, 12]],
    palette: opaque({
      o: [50, 32, 18], b: [140, 96, 60], B: [176, 128, 84], d: [104, 70, 42],
      s: [90, 60, 36], S: [190, 160, 110], P: [230, 214, 176], Q: [176, 156, 116],
      k: [150, 120, 80], K: [190, 160, 110], e: [232, 182, 62], E: [255, 226, 138],
      f: [255, 250, 228], z: [184, 146, 104],
    }),
  },
};
