// decor-parts.ts
//
// The small helpers the cottagecore shapes are built from: a painted box
// spanning two corners, a painted copy of any geometry moved into place,
// and merging painted parts into one geometry (or two groups). Pure.

import { BoxGeometry, type BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { paintGeometry } from "../paint-geometry";

/** A painted box spanning `min` to `max` in the cell's own coordinates. */
export function box(
  min: readonly [number, number, number],
  max: readonly [number, number, number],
  color: string,
): BufferGeometry {
  const geometry = new BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]).toNonIndexed();
  geometry.translate((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
  return paintGeometry(geometry, color);
}

/** A painted, non-indexed copy of `geometry` (uv dropped, so every part merges) moved to `at`. */
export function placed(geometry: BufferGeometry, at: readonly [number, number, number], color: string): BufferGeometry {
  const part = geometry.index ? geometry.toNonIndexed() : geometry;
  if (part !== geometry) {
    geometry.dispose();
  }
  part.deleteAttribute("uv");
  part.translate(at[0], at[1], at[2]);
  return paintGeometry(part, color);
}

/** Painted parts merged into one geometry. */
export function merge(parts: BufferGeometry[], what: string): BufferGeometry {
  for (const part of parts) {
    if (part.getAttribute("uv")) {
      part.deleteAttribute("uv");
    }
  }
  const merged = mergeGeometries(parts, false);
  if (!merged) {
    throw new Error(`Failed to merge ${what} geometries`);
  }
  parts.forEach((piece) => piece.dispose());
  merged.computeBoundingSphere();
  return merged;
}

/** Two merged geometries as the two groups of one (0 then 1). */
export function mergeGroups(first: BufferGeometry, second: BufferGeometry, what: string): BufferGeometry {
  const merged = mergeGeometries([first, second], true);
  if (!merged) {
    throw new Error(`Failed to merge ${what} geometry groups`);
  }
  first.dispose();
  second.dispose();
  merged.computeBoundingSphere();
  return merged;
}
