// paint-geometry.ts
//
// Vertex colouring for the block shapes built from several parts (bushes,
// the campfire, the pumpkin): each part is painted before the parts are
// merged, so one geometry — one draw call per instanced mesh — carries
// every colour, drawn with a `vertexColors` material.

import { BufferGeometry, Color, Float32BufferAttribute } from "three";

/** Stamp one flat colour onto every vertex of a geometry. */
export function paintGeometry(geometry: BufferGeometry, color: string): BufferGeometry {
  const { r, g, b } = new Color(color);
  return paintGeometryWith(geometry, () => [r, g, b]);
}

/**
 * Colour every vertex of a geometry by its position — for shading a part
 * across its surface (the pumpkin's grooves darker than its ribs).
 */
export function paintGeometryWith(
  geometry: BufferGeometry,
  colorAt: (x: number, y: number, z: number) => readonly [r: number, g: number, b: number],
): BufferGeometry {
  const positions = geometry.getAttribute("position");
  const colors = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) {
    const [r, g, b] = colorAt(positions.getX(i), positions.getY(i), positions.getZ(i));
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return geometry;
}
