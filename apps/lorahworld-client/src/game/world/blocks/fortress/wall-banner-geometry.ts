// wall-banner-geometry.ts
//
// The heraldic banner (`wall_banner` shape): hung flat against the wall
// behind its cell (-z), its face to the south (+z) before its facing turns
// it. An iron rod across the top of the cell, held off the wall by two
// brackets and capped with gold finials (vertex-coloured, the first group),
// and the cloth hanging from it — one plane, drawn from the banner's sprite
// with its ragged tails cut out (`fortress-sprites.ts`; the second group,
// `WALL_BANNER_CLOTH_GROUP`). Inside the cell. Pure.

import { BoxGeometry, PlaneGeometry, type BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { paintGeometry } from "../paint-geometry";
import { mergeGroups } from "../cottage-decor/decor-parts";

export const WALL_BANNER_IRON_GROUP = 0 as const satisfies number;
export const WALL_BANNER_CLOTH_GROUP = 1 as const satisfies number;

const IRON_COLOR = "#3A3A42";
const GOLD_COLOR = "#C8A040";

/** The rod's height in the cell, and how far off the wall it is held. */
export const WALL_BANNER_ROD_Y = 0.92 as const satisfies number;
/** The cloth: its size (the sprite's 12 × 16 proportions) and how far in front of the wall it hangs. */
export const WALL_BANNER_CLOTH_WIDTH = 0.66 as const satisfies number;
export const WALL_BANNER_CLOTH_HEIGHT = 0.86 as const satisfies number;
export const WALL_BANNER_CLOTH_Z = -0.445 as const satisfies number;

/** A painted box spanning `min` to `max`, its uv kept (it merges with the textured cloth). */
function ironBox(
  min: readonly [number, number, number],
  max: readonly [number, number, number],
  color: string,
): BufferGeometry {
  const geometry = new BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]).toNonIndexed();
  geometry.translate((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
  return paintGeometry(geometry, color);
}

export function createWallBannerGeometry(): BufferGeometry {
  const y = WALL_BANNER_ROD_Y;
  const ironParts: BufferGeometry[] = [
    ironBox([-0.4, y - 0.02, -0.445], [0.4, y + 0.02, -0.405], IRON_COLOR),
    ironBox([-0.32, y - 0.03, -0.5], [-0.28, y + 0.03, -0.405], IRON_COLOR),
    ironBox([0.28, y - 0.03, -0.5], [0.32, y + 0.03, -0.405], IRON_COLOR),
    ironBox([-0.45, y - 0.03, -0.455], [-0.4, y + 0.03, -0.395], GOLD_COLOR),
    ironBox([0.4, y - 0.03, -0.455], [0.45, y + 0.03, -0.395], GOLD_COLOR),
  ];
  const iron = mergeGeometries(ironParts, false);
  if (!iron) {
    throw new Error("Failed to merge the banner's ironwork");
  }
  ironParts.forEach((part) => part.dispose());
  const cloth = new PlaneGeometry(WALL_BANNER_CLOTH_WIDTH, WALL_BANNER_CLOTH_HEIGHT).toNonIndexed();
  cloth.translate(0, y - 0.01 - WALL_BANNER_CLOTH_HEIGHT / 2, WALL_BANNER_CLOTH_Z);
  return mergeGroups(iron, paintGeometry(cloth, "#FFFFFF"), "wall banner");
}
