// wand-sprites/wand-icon-recipes.ts
//
// Each wand's icon: which tip caps the shared shaft, where its accent
// marks fall (a birch's black flecks, rime, silver wire, glowing cracks,
// buds) and its colours. The 3D models (`game/items/wand-palettes.ts`)
// mirror these palettes.

import type { WandItemTypeId } from "@lorahworld/common/Inventory";
import type { SpritePalette } from "../sprite-raster";
import type { WandTipShape } from "./wand-icon-parts";

export interface IWandIconRecipe {
  readonly tip: WandTipShape;
  /** Pixels painted with the accent `x` (shaft pixels, or buds beside it). */
  readonly accents: readonly (readonly [number, number])[];
  readonly palette: SpritePalette;
}

export const WAND_ICON_RECIPES: Record<WandItemTypeId, IWandIconRecipe> = {
  // Pale birch flecked black, a violet crystal at its tip
  mage_wand: {
    tip: "crystal",
    accents: [[5, 9], [7, 7]],
    palette: {
      w: [232, 226, 212, 255], W: [150, 140, 124, 255],
      g: [110, 80, 150, 255], G: [76, 52, 110, 255],
      p: [150, 140, 124, 255], k: [196, 190, 200, 255],
      t: [88, 52, 150, 255], m: [150, 104, 226, 255],
      l: [206, 180, 255, 255], c: [255, 250, 255, 255],
      x: [60, 56, 52, 255],
    },
  },
  // Blue-white ash furred with rime, a shard of ice at its tip
  frost_wand: {
    tip: "shard",
    accents: [[4, 10], [6, 8], [8, 7]],
    palette: {
      w: [200, 226, 240, 255], W: [120, 150, 176, 255],
      g: [70, 96, 130, 255], G: [48, 68, 96, 255],
      p: [120, 150, 176, 255], k: [220, 240, 255, 255],
      t: [52, 124, 176, 255], m: [132, 204, 238, 255],
      l: [204, 240, 255, 255], c: [255, 255, 255, 255],
      x: [255, 255, 255, 255],
    },
  },
  // Gilded rosewood wound with silver wire, a pearl of light at its tip
  enchanter_wand: {
    tip: "orb",
    accents: [[6, 8], [8, 7]],
    palette: {
      w: [176, 92, 70, 255], W: [118, 56, 44, 255],
      g: [214, 176, 80, 255], G: [160, 120, 40, 255],
      p: [214, 176, 80, 255], k: [214, 176, 80, 255],
      t: [176, 150, 170, 255], m: [226, 214, 232, 255],
      l: [246, 240, 250, 255], c: [255, 255, 255, 255],
      x: [214, 220, 230, 255],
    },
  },
  // Charred blackthorn with embers in its cracks, a live coal at its tip
  ember_wand: {
    tip: "orb",
    accents: [[6, 9], [8, 7]],
    palette: {
      w: [70, 58, 54, 255], W: [36, 30, 28, 255],
      g: [96, 64, 40, 255], G: [60, 40, 26, 255],
      p: [36, 30, 28, 255], k: [90, 84, 80, 255],
      t: [120, 24, 8, 255], m: [226, 70, 18, 255],
      l: [255, 150, 40, 255], c: [255, 230, 120, 255],
      x: [255, 110, 30, 255],
    },
  },
  // Sea-worn driftwood, a bead of swirling water at its tip
  tide_wand: {
    tip: "orb",
    accents: [],
    palette: {
      w: [206, 196, 172, 255], W: [148, 138, 116, 255],
      g: [60, 110, 150, 255], G: [40, 80, 116, 255],
      p: [148, 138, 116, 255], k: [120, 170, 190, 255],
      t: [24, 96, 196, 255], m: [73, 160, 255, 255],
      l: [150, 215, 255, 255], c: [230, 248, 255, 255],
      x: [240, 236, 226, 255],
    },
  },
  // Pale willow, a white feather bound at its tip
  gale_wand: {
    tip: "feather",
    accents: [],
    palette: {
      w: [226, 220, 184, 255], W: [160, 150, 112, 255],
      g: [95, 179, 154, 255], G: [60, 130, 110, 255],
      p: [160, 150, 112, 255], k: [184, 245, 230, 255],
      t: [95, 179, 154, 255], m: [184, 245, 230, 255],
      l: [242, 255, 251, 255], c: [255, 255, 255, 255],
      x: [255, 255, 255, 255],
    },
  },
  // Knotted root-wood clutching a pebble of bedrock
  stone_wand: {
    tip: "pebble",
    accents: [[6, 8]],
    palette: {
      w: [138, 100, 62, 255], W: [92, 64, 38, 255],
      g: [110, 80, 50, 255], G: [74, 52, 30, 255],
      p: [92, 64, 38, 255], k: [92, 64, 38, 255],
      t: [62, 58, 56, 255], m: [128, 124, 120, 255],
      l: [170, 166, 160, 255], c: [210, 206, 200, 255],
      x: [74, 52, 30, 255],
    },
  },
  // A green willow switch, budding, a warm glow at its tip
  willow_wand: {
    tip: "bud",
    accents: [[5, 8], [8, 8]],
    palette: {
      w: [150, 190, 96, 255], W: [92, 130, 58, 255],
      g: [120, 90, 52, 255], G: [84, 60, 34, 255],
      p: [92, 130, 58, 255], k: [92, 130, 58, 255],
      t: [31, 157, 69, 255], m: [94, 232, 120, 255],
      l: [216, 255, 224, 255], c: [255, 250, 200, 255],
      x: [70, 170, 70, 255],
    },
  },
};
