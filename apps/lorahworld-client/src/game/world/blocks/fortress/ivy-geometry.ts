// ivy-geometry.ts
//
// Ivy (`ivy` shape): leaves lying flat against the wall behind its cell
// (-z), their face to the south (+z) before its facing turns them. Two
// planes of the ivy sprite (`fortress-sprites.ts`), the full face of the
// cell so a column of them runs on unbroken up the wall: one just off the
// stone, and a second a little further out drawn mirrored and half a block
// up the sprite, so the leaves stand in two layers rather than reading as a
// painting. Only the outer layer stirs in the wind
// (`weather/block-sway-weights.ts`). Pure.

import { PlaneGeometry, type BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { paintGeometry } from "../paint-geometry";

/** How far off the wall (the cell's back face, z = -0.5) each layer of leaves lies. */
export const IVY_INNER_Z = -0.47 as const satisfies number;
export const IVY_OUTER_Z = -0.42 as const satisfies number;

function layer(z: number, mirrored: boolean): BufferGeometry {
  const plane = new PlaneGeometry(1, 1).toNonIndexed();
  plane.translate(0, 0.5, z);
  if (mirrored) {
    const uv = plane.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, 1 - uv.getX(i), uv.getY(i) + 0.5);
    }
  }
  return paintGeometry(plane, "#FFFFFF");
}

export function createIvyGeometry(): BufferGeometry {
  const layers = [layer(IVY_INNER_Z, false), layer(IVY_OUTER_Z, true)];
  const merged = mergeGeometries(layers, false);
  if (!merged) {
    throw new Error("Failed to merge the ivy's layers");
  }
  layers.forEach((part) => part.dispose());
  merged.computeBoundingSphere();
  return merged;
}
