// castle-block-appearance.ts
//
// How the Demon King's Castle's furniture looks (see the common package's
// castle-block-types.ts), split out of block-appearance.ts: the `carpet`
// shape — a thin slab of crimson velvet lying on the cell floor, textured
// from its pixel-art recipe —, the `banner` shape — an iron standard on a
// foot, its crossbar hung with a black banner bearing the horned sigil in
// crimson — and the `throne` shape — a seat of black stone, crimson
// cushioned, under a high back crowned with gold and a pair of curling
// horns. The banner and the throne face south (+z) and are built of
// vertex-coloured parts merged into one geometry each, drawn larger than
// their cell by their type's display scale. The drawbridge's `railing`
// lives in railing-block-appearance.ts.

import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  MeshStandardMaterial,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BLOCK_SIZE, type BlockShape, type BlockType } from "@lorahworld/common/Blocks";
import { getBlockFaceTexture } from "../textures/texture-factory";
import { BLOCK_TYPE_COLORS } from "./block-colors";
import { paintGeometry } from "./paint-geometry";
import { createRailingGeometry } from "./railing-block-appearance";

/** How thick the carpet lies on the floor (one texture pixel). */
export const CARPET_HEIGHT = BLOCK_SIZE / 16;

const IRON_COLOR = "#3A3A40";
const GOLD_COLOR = "#C8A040";
const BANNER_CLOTH_COLOR = BLOCK_TYPE_COLORS.DEMON_BANNER;
const SIGIL_COLOR = "#B81C24";
const THRONE_STONE_COLOR = BLOCK_TYPE_COLORS.DEMON_THRONE;
const THRONE_CUSHION_COLOR = "#8E1424";
const HORN_COLOR = "#D8C8A4";

/** A box of the given size with its centre at (x, y, z), painted. */
function part(
  size: readonly [number, number, number],
  at: readonly [number, number, number],
  color: string,
): BufferGeometry {
  const box = new BoxGeometry(size[0], size[1], size[2]).toNonIndexed();
  box.translate(at[0], at[1], at[2]);
  return paintGeometry(box, color);
}

/** A horn: a cone from (x, y, z) leaning out to `side` and back. */
function horn(side: -1 | 1, at: readonly [number, number, number], length: number, radius: number): BufferGeometry {
  const cone = new ConeGeometry(radius, length, 6).toNonIndexed();
  cone.translate(0, length / 2, 0);
  cone.rotateZ(-side * 0.55);
  cone.rotateX(-0.15);
  cone.translate(at[0], at[1], at[2]);
  return paintGeometry(cone, HORN_COLOR);
}

function merge(parts: BufferGeometry[], what: string): BufferGeometry {
  const merged = mergeGeometries(parts, false);
  if (!merged) {
    throw new Error(`Failed to merge ${what} geometries`);
  }
  parts.forEach((piece) => piece.dispose());
  merged.computeBoundingSphere();
  return merged;
}

export function createCarpetGeometry(): BufferGeometry {
  const slab = new BoxGeometry(BLOCK_SIZE, CARPET_HEIGHT, BLOCK_SIZE).toNonIndexed();
  slab.translate(0, CARPET_HEIGHT / 2, 0);
  slab.clearGroups();
  slab.computeBoundingSphere();
  return slab;
}

/**
 * The banner: a foot and a pole of iron up the middle of the cell, a
 * crossbar near its top with gold finials, and the black cloth hanging in
 * front of the pole with the crimson sigil — a diamond between two horns —
 * on its face.
 */
export function createBannerGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [
    part([0.3, 0.05, 0.3], [0, 0.025, 0], IRON_COLOR),
    part([0.05, 0.92, 0.05], [0, 0.46, 0], IRON_COLOR),
    part([0.5, 0.04, 0.04], [0, 0.88, 0.02], IRON_COLOR),
    part([0.06, 0.06, 0.06], [-0.25, 0.88, 0.02], GOLD_COLOR),
    part([0.06, 0.06, 0.06], [0.25, 0.88, 0.02], GOLD_COLOR),
    part([0.06, 0.07, 0.06], [0, 0.955, 0], GOLD_COLOR),
    // The cloth, hanging from the crossbar, cut into two tails at the foot
    part([0.42, 0.42, 0.02], [0, 0.65, 0.05], BANNER_CLOTH_COLOR),
    part([0.18, 0.12, 0.02], [-0.12, 0.38, 0.05], BANNER_CLOTH_COLOR),
    part([0.18, 0.12, 0.02], [0.12, 0.38, 0.05], BANNER_CLOTH_COLOR),
  ];
  const sigil = part([0.12, 0.12, 0.012], [0, 0, 0], SIGIL_COLOR);
  sigil.rotateZ(Math.PI / 4);
  sigil.translate(0, 0.62, 0.065);
  parts.push(sigil);
  for (const side of [-1, 1] as const) {
    const sigilHorn = part([0.03, 0.14, 0.012], [0, 0, 0], SIGIL_COLOR);
    sigilHorn.rotateZ(-side * 0.5);
    sigilHorn.translate(side * 0.1, 0.74, 0.065);
    parts.push(sigilHorn);
  }
  return merge(parts, "banner");
}

/**
 * The throne: a block of a seat with a crimson cushion and armrests, a
 * high back behind it hung with a crimson panel and capped in gold, and a
 * horn curling up and out from either top corner of the back.
 */
export function createThroneGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [
    // The dais it stands on, the seat and its cushion
    part([0.9, 0.06, 0.8], [0, 0.03, -0.05], THRONE_STONE_COLOR),
    part([0.66, 0.3, 0.5], [0, 0.21, 0.02], THRONE_STONE_COLOR),
    part([0.56, 0.05, 0.42], [0, 0.385, 0.04], THRONE_CUSHION_COLOR),
    // Armrests
    part([0.1, 0.16, 0.48], [-0.32, 0.44, 0.02], THRONE_STONE_COLOR),
    part([0.1, 0.16, 0.48], [0.32, 0.44, 0.02], THRONE_STONE_COLOR),
    part([0.12, 0.04, 0.12], [-0.32, 0.54, 0.22], GOLD_COLOR),
    part([0.12, 0.04, 0.12], [0.32, 0.54, 0.22], GOLD_COLOR),
    // The high back, its panel, and its gold cap
    part([0.66, 0.5, 0.12], [0, 0.61, -0.25], THRONE_STONE_COLOR),
    part([0.42, 0.36, 0.02], [0, 0.6, -0.18], THRONE_CUSHION_COLOR),
    part([0.3, 0.1, 0.1], [0, 0.89, -0.25], THRONE_STONE_COLOR),
    part([0.7, 0.04, 0.14], [0, 0.88, -0.25], GOLD_COLOR),
    part([0.08, 0.06, 0.08], [0, 0.93, -0.25], GOLD_COLOR),
    horn(-1, [-0.28, 0.86, -0.25], 0.11, 0.045),
    horn(1, [0.28, 0.86, -0.25], 0.11, 0.045),
  ];
  return merge(parts, "throne");
}

/** The geometry of a castle shape, or null for every other shape. */
export function createCastleShapeGeometry(shape: BlockShape): BufferGeometry | null {
  switch (shape) {
    case "carpet":
      return createCarpetGeometry();
    case "banner":
      return createBannerGeometry();
    case "throne":
      return createThroneGeometry();
    case "railing":
      return createRailingGeometry();
    default:
      return null;
  }
}

/**
 * The material of a castle furnishing, or null for every other block: the
 * carpet's velvet texture, the banner's and the throne's baked-in colours.
 */
export function createCastleBlockMaterial(
  block_type: BlockType,
  shape: BlockShape,
): MeshStandardMaterial | null {
  if (shape === "carpet") {
    const map = getBlockFaceTexture(block_type, "top");
    return new MeshStandardMaterial({
      color: map ? new Color("#FFFFFF") : new Color(BLOCK_TYPE_COLORS[block_type]),
      map,
      roughness: 1,
    });
  }
  if (shape === "banner" || shape === "throne" || shape === "railing") {
    return new MeshStandardMaterial({
      vertexColors: true,
      roughness: shape === "throne" ? 0.7 : 0.95,
      flatShading: true,
    });
  }
  return null;
}
