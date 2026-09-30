// bee-hive-textures.ts
//
// The bee hive's faces, one set per fill stage (the hive block's growth
// stage, 0 empty to 4 full — see @lorahworld/common/Farming): coils of
// straw and wax, a dark entrance on the front, and honey that seeps out
// more with every stage — drips running down from the lid, a pool on
// top, honey oozing from the entrance of a full hive. That is how a player
// tells from afar that a hive is ready to harvest; a full hive's honey
// also glows a little (the renderer feeds `renderBeeHiveHoneyMask` back as
// its emissive map). Pure, like the other recipes.

import { BEE_HIVE_GROWTH_STAGES } from "@lorahworld/common/Blocks";
import {
  BLOCK_FACE_TEXTURE_SIZE,
  renderSurfaceTexture,
  type IPixelImage,
  type ISurfaceTextureRecipe,
  type RGB,
} from "./pixel-textures";

/** The faces the hive draws differently: the front carries the entrance. */
export const BEE_HIVE_FACES = ["side", "front", "top", "bottom"] as const;
export type BeeHiveFace = (typeof BEE_HIVE_FACES)[number];

/** A full hive: the last of the hive block's growth stages. */
const FULL_STAGE = BEE_HIVE_GROWTH_STAGES - 1;

const SIZE = BLOCK_FACE_TEXTURE_SIZE;

const STRAW_SIDE: ISurfaceTextureRecipe = {
  seed: 0xbee1,
  base: [218, 194, 140],
  contrast: 0.1,
  strata: { color: [166, 136, 88], period: 3 },
  flecks: [
    { chance: 0.05, color: [238, 222, 180] },
    { chance: 0.03, color: [136, 108, 66] },
  ],
};

const STRAW_TOP: ISurfaceTextureRecipe = {
  seed: 0xbee2,
  base: [208, 182, 128],
  contrast: 0.1,
  rings: { color: [160, 128, 80], spacing: 3, wobble: 0.5, rim: [136, 106, 62] },
};

const STRAW_BOTTOM: ISurfaceTextureRecipe = {
  seed: 0xbee3,
  base: [168, 140, 94],
  contrast: 0.14,
  flecks: [{ chance: 0.05, color: [124, 98, 60] }],
};

const HONEY: RGB = [240, 150, 16];
const HONEY_LIGHT: RGB = [255, 206, 64];
const HONEY_DEEP: RGB = [186, 92, 6];
const ENTRANCE: RGB = [46, 28, 14];
const ENTRANCE_DEEP: RGB = [26, 14, 6];

/** Drips running down from the lid: column and length when full. */
const SIDE_DRIPS: readonly (readonly [x: number, full_length: number])[] = [
  [2, 6],
  [5, 3],
  [9, 9],
  [13, 5],
];

/** The entrance: a small dark oval low on the front face (x, y, deep?). */
const ENTRANCE_PIXELS: readonly (readonly [number, number, boolean])[] = [
  [7, 9, false],
  [8, 9, false],
  [6, 10, false],
  [7, 10, true],
  [8, 10, true],
  [9, 10, false],
  [6, 11, false],
  [7, 11, true],
  [8, 11, true],
  [9, 11, false],
  [7, 12, false],
  [8, 12, false],
];

type HoneyPixels = Map<number, RGB>;

function put(pixels: HoneyPixels, x: number, y: number, color: RGB): void {
  if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) {
    pixels.set(y * SIZE + x, color);
  }
}

/** A drip from row `top` down `length` pixels, a heavier bead at its tip. */
function drip(pixels: HoneyPixels, x: number, top: number, length: number): void {
  for (let i = 0; i < length; i++) {
    const tip = i === length - 1;
    put(pixels, x, top + i, tip ? HONEY_DEEP : i === 0 ? HONEY_LIGHT : HONEY);
    if (tip && length > 2) {
      put(pixels, x + 1, top + i, HONEY_DEEP); // the bead swells
    }
  }
}

/** Every honey pixel of a face at a stage, with its colour. */
function honeyPixels(face: BeeHiveFace, stage: number): HoneyPixels {
  const pixels: HoneyPixels = new Map();
  const fill = Math.max(0, Math.min(FULL_STAGE, stage)) / FULL_STAGE;
  if (face === "side" || face === "front") {
    for (const [x, full_length] of SIDE_DRIPS) {
      if (face === "front" && x >= 5 && x <= 10) {
        continue; // the entrance's own honey runs down the middle instead
      }
      drip(pixels, x, 0, Math.round(full_length * fill));
    }
    if (stage >= FULL_STAGE) {
      // Brimming over: a band of honey along the lid
      for (let x = 0; x < SIZE; x++) {
        put(pixels, x, 0, x % 3 === 0 ? HONEY_LIGHT : HONEY);
      }
    }
  }
  if (face === "front" && stage >= FULL_STAGE - 1) {
    // Honey oozing from the entrance, down to the foot of a full hive
    drip(pixels, 7, 13, stage >= FULL_STAGE ? 3 : 1);
    drip(pixels, 8, 13, stage >= FULL_STAGE ? 2 : 1);
    if (stage >= FULL_STAGE) {
      for (const [x, y] of [[6, 12], [9, 12], [5, 11], [10, 11]] as const) {
        put(pixels, x, y, HONEY);
      }
    }
  }
  if (face === "top" && stage >= 2) {
    // A pool of honey welling up in the middle of the lid
    const radius = (stage - 1) * 1.3;
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const distance = Math.hypot(x + 0.5 - SIZE / 2, y + 0.5 - SIZE / 2);
        if (distance <= radius) {
          put(pixels, x, y, distance < radius - 1.2 ? HONEY : HONEY_DEEP);
        }
      }
    }
    put(pixels, 7, 7, HONEY_LIGHT);
  }
  return pixels;
}

function baseRecipe(face: BeeHiveFace): ISurfaceTextureRecipe {
  switch (face) {
    case "side":
    case "front":
      return STRAW_SIDE;
    case "top":
      return STRAW_TOP;
    case "bottom":
      return STRAW_BOTTOM;
  }
}

function setPixel(data: Uint8ClampedArray, index: number, color: RGB): void {
  data[index * 4] = color[0];
  data[index * 4 + 1] = color[1];
  data[index * 4 + 2] = color[2];
  data[index * 4 + 3] = 255;
}

/** One face of the hive at a fill stage (0 empty .. 4 full). */
export function renderBeeHiveFace(face: BeeHiveFace, stage: number): IPixelImage {
  const image = renderSurfaceTexture(baseRecipe(face), SIZE);
  const data = new Uint8ClampedArray(image.data);
  if (face === "front") {
    for (const [x, y, deep] of ENTRANCE_PIXELS) {
      setPixel(data, y * SIZE + x, deep ? ENTRANCE_DEEP : ENTRANCE);
    }
  }
  for (const [index, color] of honeyPixels(face, stage)) {
    setPixel(data, index, color);
  }
  return { width: SIZE, height: SIZE, data };
}

/**
 * The honey of a face as a mask — white where honey is, black elsewhere —
 * for the full hive's glow (the renderer's emissive map).
 */
export function renderBeeHiveHoneyMask(face: BeeHiveFace, stage: number): IPixelImage {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let index = 0; index < SIZE * SIZE; index++) {
    data[index * 4 + 3] = 255;
  }
  for (const index of honeyPixels(face, stage).keys()) {
    setPixel(data, index, [255, 255, 255]);
  }
  return { width: SIZE, height: SIZE, data };
}

/** How many honey pixels a face shows at a stage (for the tests). */
export function countBeeHiveHoneyPixels(face: BeeHiveFace, stage: number): number {
  return honeyPixels(face, stage).size;
}
