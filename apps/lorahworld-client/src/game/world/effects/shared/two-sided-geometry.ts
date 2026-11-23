// two-sided-geometry.ts
//
// A surface seen from both sides without a double-sided material (which
// would be a shader program of its own, compiled mid-game the first time
// it is drawn — see `effect-materials.ts`): every triangle twice, once
// each way round. For the unlit glows only — the copy carries no normals.

import { BufferGeometry, Float32BufferAttribute } from "three";

/** `geometry`'s triangles, each also wound the other way, as a new position-only geometry. */
export function twoSidedGeometry(geometry: BufferGeometry): BufferGeometry {
  const source: BufferGeometry = geometry.index ? geometry.toNonIndexed() : geometry;
  const positions = source.getAttribute("position").array as ArrayLike<number>;
  const out = new Float32Array(positions.length * 2);
  out.set(positions as Float32Array, 0);
  const offset: number = positions.length;
  for (let t = 0; t < positions.length; t += 9) {
    // a, c, b: the same triangle, facing the other way
    for (let axis = 0; axis < 3; axis++) {
      out[offset + t + axis] = positions[t + axis]!;
      out[offset + t + 3 + axis] = positions[t + 6 + axis]!;
      out[offset + t + 6 + axis] = positions[t + 3 + axis]!;
    }
  }
  if (source !== geometry) source.dispose();
  const result = new BufferGeometry();
  result.setAttribute("position", new Float32BufferAttribute(out, 3));
  return result;
}

export default twoSidedGeometry;
