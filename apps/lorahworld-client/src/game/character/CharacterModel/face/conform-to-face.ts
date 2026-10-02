import type { BufferGeometry } from "three";

/**
 * Wrap a flat decoration onto the face: `geometry` is authored around the
 * origin in the face's plane (x across, y up, z standing off the skin), and
 * each vertex is moved to `(anchorX + x, anchorY + y, surfaceZ + z)` — so a
 * mouth drawn flat follows the curve of the cheeks. Mutates and returns
 * the geometry.
 */
export function conformToFace(
  geometry: BufferGeometry,
  anchorX: number,
  anchorY: number,
  surfaceZ: (x: number, y: number) => number,
): BufferGeometry {
  const positions = geometry.getAttribute("position");
  for (let index = 0; index < positions.count; index++) {
    const x: number = anchorX + positions.getX(index);
    const y: number = anchorY + positions.getY(index);
    positions.setXYZ(index, x, y, surfaceZ(x, y) + positions.getZ(index));
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
