// bounding-sphere.ts
//
// The bounding sphere of a run of xyz positions, computed the way three.js's
// `BufferGeometry.computeBoundingSphere` does it — centred on the bounding
// box, as far out as the farthest vertex — so a region's geometry arrives
// from the terrain worker with its culling sphere ready and the main thread
// never walks its vertices. Pure.

export interface IBoundingSphere {
  center: [number, number, number];
  radius: number;
}

export function boundingSphereOf(positions: Float32Array): IBoundingSphere {
  if (positions.length < 3) {
    return { center: [0, 0, 0], radius: 0 };
  }
  let min_x = Infinity;
  let min_y = Infinity;
  let min_z = Infinity;
  let max_x = -Infinity;
  let max_y = -Infinity;
  let max_z = -Infinity;
  for (let i = 0; i + 2 < positions.length; i += 3) {
    const x = positions[i]!;
    const y = positions[i + 1]!;
    const z = positions[i + 2]!;
    if (x < min_x) min_x = x;
    if (y < min_y) min_y = y;
    if (z < min_z) min_z = z;
    if (x > max_x) max_x = x;
    if (y > max_y) max_y = y;
    if (z > max_z) max_z = z;
  }
  const cx = (min_x + max_x) / 2;
  const cy = (min_y + max_y) / 2;
  const cz = (min_z + max_z) / 2;
  let farthest = 0;
  for (let i = 0; i + 2 < positions.length; i += 3) {
    const dx = positions[i]! - cx;
    const dy = positions[i + 1]! - cy;
    const dz = positions[i + 2]! - cz;
    const distance = dx * dx + dy * dy + dz * dz;
    if (distance > farthest) farthest = distance;
  }
  return { center: [cx, cy, cz], radius: Math.sqrt(farthest) };
}
