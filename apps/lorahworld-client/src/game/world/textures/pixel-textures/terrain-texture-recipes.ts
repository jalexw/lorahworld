// terrain-texture-recipes.ts
//
// The ground's recipes, one per terrain type: a warm, soft palette — a
// spring meadow's yellow-green, honeyed earth, cream sand, lavender-grey
// rock — with gentle noise and little hand-drawn motifs (tufts of grass, a
// meadow flower here and there, pebbles, fallen leaves) in place of harsh
// per-pixel speckle. Cube blocks quarried from the ground share these (see
// block-face-textures.ts), so a dirt block matches the bank it came from.

import type { TerrainType } from "@lorahworld/common/Terrain";
import { TERRAIN_TEXTURE_SIZE, type IPixelImage } from "./pixel-image";
import type { ISurfaceTextureRecipe } from "./surface-recipe";
import { renderSurfaceTexture } from "./render-surface-texture";
import {
  DRIFT,
  FALLEN_LEAF,
  GRASS_BLADES,
  GRASS_TUFT,
  MEADOW_FLOWER,
  PEBBLE,
} from "./surface-motifs";

export const TERRAIN_TEXTURE_RECIPES: Record<TerrainType, ISurfaceTextureRecipe> = {
  // A spring meadow: soft yellow-green dotted with tufts of brighter blades,
  // and now and then a little white or pink flower.
  GRASS: {
    seed: 0x6ea5,
    base: [100, 176, 70],
    contrast: 0.12,
    flecks: [
      { chance: 0.05, color: [136, 200, 90] }, // sunlit blades
      { chance: 0.05, color: [80, 150, 64] }, // shaded blades
    ],
    motifs: [
      { shape: GRASS_TUFT, color: [156, 214, 104], accent: [70, 136, 60], cell: 8, chance: 0.6 },
      { shape: GRASS_BLADES, color: [134, 198, 88], accent: [76, 142, 62], cell: 8, chance: 0.35 },
      { shape: MEADOW_FLOWER, color: [252, 248, 232], accent: [250, 204, 84], cell: 16, chance: 0.18 },
      { shape: MEADOW_FLOWER, color: [248, 178, 204], accent: [252, 232, 140], cell: 16, chance: 0.08 },
    ],
  },
  SAND: {
    seed: 0x5a4d,
    base: [240, 224, 176],
    contrast: 0.07,
    flecks: [
      { chance: 0.05, color: [252, 244, 214] },
      { chance: 0.03, color: [218, 198, 150] },
    ],
    cracks: { color: [226, 206, 156], width: 0.03 }, // the seams between ripples
    motifs: [{ shape: DRIFT, color: [252, 242, 208], accent: [222, 202, 152], cell: 16, chance: 0.3 }],
  },
  STONE: {
    seed: 0x570e,
    base: [150, 146, 148],
    contrast: 0.12,
    flecks: [
      { chance: 0.04, color: [178, 174, 174] },
      { chance: 0.03, color: [122, 118, 124] },
    ],
    cracks: { color: [118, 114, 122], width: 0.04 },
  },
  DIRT: {
    seed: 0xd1a7,
    base: [154, 108, 70],
    contrast: 0.12,
    flecks: [
      { chance: 0.05, color: [182, 136, 94] }, // grit catching the light
      { chance: 0.05, color: [122, 82, 52] }, // dark clods
    ],
    motifs: [{ shape: PEBBLE, color: [196, 156, 116], accent: [112, 76, 50], cell: 8, chance: 0.45 }],
  },
  OCEAN: {
    seed: 0x0cea,
    base: [124, 196, 214],
    contrast: 0.1,
    flecks: [{ chance: 0.02, color: [220, 244, 248] }], // glints
    cracks: { color: [176, 226, 238], width: 0.05 }, // wave crests
  },
  SNOW: {
    seed: 0x5a0e,
    base: [240, 244, 250],
    contrast: 0.05,
    flecks: [
      { chance: 0.04, color: [255, 255, 255] }, // sparkle
      { chance: 0.03, color: [214, 222, 240] }, // drifts in shadow
    ],
    motifs: [{ shape: DRIFT, color: [255, 255, 255], accent: [218, 226, 244], cell: 8, chance: 0.4 }],
  },
  ICE: {
    seed: 0x1ce0,
    base: [172, 216, 240],
    contrast: 0.1,
    flecks: [{ chance: 0.03, color: [226, 244, 252] }], // glints
    cracks: { color: [136, 186, 224], width: 0.035 }, // fissures
  },
  GRAVEL: {
    seed: 0x64a7,
    base: [146, 140, 136],
    contrast: 0.1,
    flecks: [
      { chance: 0.08, color: [176, 170, 162] }, // pale grit
      { chance: 0.06, color: [112, 108, 106] }, // dark grit
      { chance: 0.03, color: [164, 144, 120] }, // the odd brown speck
    ],
    motifs: [{ shape: PEBBLE, color: [182, 176, 168], accent: [108, 104, 102], cell: 4, chance: 0.5 }],
  },
  DRY_GRASS: {
    seed: 0xd276,
    base: [196, 176, 96],
    contrast: 0.12,
    flecks: [
      { chance: 0.05, color: [224, 206, 124] }, // sun-bleached blades
      { chance: 0.05, color: [160, 140, 72] }, // dry stalks
    ],
    motifs: [{ shape: GRASS_TUFT, color: [232, 214, 136], accent: [150, 130, 66], cell: 8, chance: 0.55 }],
  },
  // Grass gone tawny with the season, strewn with fallen leaves in the
  // colours of the trees overhead: maple orange and scarlet, aspen gold —
  // and the last green tufts poking through.
  AUTUMN_GRASS: {
    seed: 0xa07e,
    base: [176, 140, 74],
    contrast: 0.12,
    flecks: [
      { chance: 0.04, color: [206, 168, 96] },
      { chance: 0.04, color: [146, 112, 58] },
    ],
    motifs: [
      { shape: FALLEN_LEAF, color: [232, 128, 52], accent: [190, 86, 40], cell: 8, chance: 0.45 },
      { shape: FALLEN_LEAF, color: [240, 196, 76], accent: [196, 146, 48], cell: 8, chance: 0.35 },
      { shape: FALLEN_LEAF, color: [204, 72, 50], accent: [150, 50, 38], cell: 8, chance: 0.22 },
      { shape: GRASS_TUFT, color: [140, 160, 76], accent: [110, 130, 60], cell: 16, chance: 0.3 },
    ],
  },
  // A town's paving: rounded stones worn nearly flat, two to a block,
  // in warm greys a shade apart — here and there a sandy one, or one gone
  // green with moss — bedded in darker joints. Browner and flatter than the
  // cobblestone block's fieldstones, so a street never reads as a wall
  // laid on its side.
  COBBLESTONE: {
    seed: 0xc0bb,
    base: [166, 156, 142],
    contrast: 0.05,
    flecks: [
      { chance: 0.05, color: [190, 180, 164] }, // worn, pale grit
      { chance: 0.04, color: [136, 128, 118] }, // pits
    ],
    fieldstones: {
      mortar: [135, 126, 114],
      cells: 8,
      tones: [
        [178, 168, 154],
        [166, 157, 144],
        [154, 146, 136],
        [172, 164, 154],
        [160, 152, 144],
        [182, 174, 162],
        [150, 143, 135],
        [170, 158, 142],
        [174, 166, 156],
        [158, 148, 134],
        [182, 166, 140], // a sandy one
        [148, 152, 128], // a mossy one
      ],
      mortar_width: 1,
      relief: 0.6,
    },
    softness: 0.55,
  },
};

export function renderTerrainTexture(terrain_type: TerrainType): IPixelImage {
  return renderSurfaceTexture(TERRAIN_TEXTURE_RECIPES[terrain_type], TERRAIN_TEXTURE_SIZE);
}
