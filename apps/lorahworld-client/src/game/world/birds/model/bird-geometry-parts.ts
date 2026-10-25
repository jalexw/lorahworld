// bird-geometry-parts.ts
//
// The small geometry helpers the bird models are built from: painting a
// part one colour (or by position, face by face so bands stay crisp),
// mirroring a part to the other side (positions flipped, triangles rewound
// so it still faces out) and merging painted parts into one buffer. Parts
// are non-indexed and carry only positions, normals and colours, so any
// of them merge.

import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Strip a part down to what the models carry (non-indexed; position, normal). */
export function prepared(geometry: BufferGeometry): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  if (flat !== geometry) {
    geometry.dispose();
  }
  flat.deleteAttribute("uv");
  return flat;
}

/** Colour each triangle of a part by the colour `colorAt` picks at its centroid. */
export function paintFaces(
  geometry: BufferGeometry,
  colorAt: (x: number, y: number, z: number) => string,
): BufferGeometry {
  const position = geometry.getAttribute("position");
  const colors = new Float32Array(position.count * 3);
  const color = new Color();
  for (let i = 0; i + 2 < position.count; i += 3) {
    color.set(
      colorAt(
        (position.getX(i) + position.getX(i + 1) + position.getX(i + 2)) / 3,
        (position.getY(i) + position.getY(i + 1) + position.getY(i + 2)) / 3,
        (position.getZ(i) + position.getZ(i + 1) + position.getZ(i + 2)) / 3,
      ),
    );
    for (let v = i; v < i + 3; v++) {
      colors[v * 3] = color.r;
      colors[v * 3 + 1] = color.g;
      colors[v * 3 + 2] = color.b;
    }
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return geometry;
}

/** A copy of a (non-indexed) part mirrored across x = 0, still facing outward. */
export function mirroredX(geometry: BufferGeometry): BufferGeometry {
  const mirror = geometry.clone();
  for (const name of ["position", "normal"]) {
    const attribute = mirror.getAttribute(name);
    if (!attribute) {
      continue;
    }
    for (let i = 0; i < attribute.count; i++) {
      attribute.setX(i, -attribute.getX(i));
    }
  }
  // Mirroring turns every triangle inside out: swap two corners of each
  for (const name of Object.keys(mirror.attributes)) {
    const attribute = mirror.getAttribute(name);
    const size: number = attribute.itemSize;
    const array = attribute.array as Float32Array;
    for (let i = 0; i + 2 < attribute.count; i += 3) {
      for (let k = 0; k < size; k++) {
        const a: number = (i + 1) * size + k;
        const b: number = (i + 2) * size + k;
        const held: number = array[a]!;
        array[a] = array[b]!;
        array[b] = held;
      }
    }
    attribute.needsUpdate = true;
  }
  mirror.computeBoundingBox();
  mirror.computeBoundingSphere();
  return mirror;
}

/** Merge painted parts into one geometry (disposing the parts). */
export function mergedParts(parts: BufferGeometry[], what: string): BufferGeometry {
  const merged = mergeGeometries(parts, false);
  if (!merged) {
    throw new Error(`Failed to merge ${what} geometry`);
  }
  parts.forEach((part) => part.dispose());
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}
