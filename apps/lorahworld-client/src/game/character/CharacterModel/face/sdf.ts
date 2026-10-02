/**
 * Signed distance helpers the sculpted head is built from. Each primitive
 * returns (approximately) the signed distance from a point to its surface —
 * negative inside — and the smooth combinators blend primitives into one
 * organic surface instead of meeting at creases. Only the zero set matters
 * to the head (it is where the mesh goes), so the cheap approximate
 * distances (the ellipsoid's) are good enough.
 */

export type Vec3 = readonly [number, number, number];

/** A signed distance field over head space. */
export type DistanceField = (x: number, y: number, z: number) => number;

/**
 * Polynomial smooth minimum: the union of two fields with the seam rounded
 * over a band `k` wide.
 */
export function smoothUnion(a: number, b: number, k: number): number {
  const h: number = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/** The smooth intersection of two fields (a smooth maximum). */
export function smoothIntersect(a: number, b: number, k: number): number {
  return -smoothUnion(-a, -b, k);
}

/** `a` with `b` carved out of it, the cut's edge rounded over `k`. */
export function smoothSubtract(a: number, b: number, k: number): number {
  return smoothIntersect(a, -b, k);
}

export function sphereDistance(
  x: number,
  y: number,
  z: number,
  center: Vec3,
  radius: number,
): number {
  const dx: number = x - center[0];
  const dy: number = y - center[1];
  const dz: number = z - center[2];
  // (Math.hypot is several times slower, and a head mesh evaluates its
  // field hundreds of thousands of times)
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - radius;
}

/**
 * Approximate distance to an axis-aligned ellipsoid (Inigo Quilez's bound):
 * exact on the surface, which is all the head needs.
 */
export function ellipsoidDistance(
  x: number,
  y: number,
  z: number,
  center: Vec3,
  radii: Vec3,
): number {
  const px: number = (x - center[0]) / radii[0];
  const py: number = (y - center[1]) / radii[1];
  const pz: number = (z - center[2]) / radii[2];
  const k0: number = Math.sqrt(px * px + py * py + pz * pz);
  const qx: number = px / radii[0];
  const qy: number = py / radii[1];
  const qz: number = pz / radii[2];
  const k1: number = Math.sqrt(qx * qx + qy * qy + qz * qz);
  if (k1 === 0) {
    return -Math.min(radii[0], radii[1], radii[2]);
  }
  return (k0 * (k0 - 1)) / k1;
}

/** Distance to an axis-aligned box with half-extents `halfSize`, its edges rounded by `rounding`. */
export function roundedBoxDistance(
  x: number,
  y: number,
  z: number,
  center: Vec3,
  halfSize: Vec3,
  rounding: number,
): number {
  const qx: number = Math.abs(x - center[0]) - halfSize[0] + rounding;
  const qy: number = Math.abs(y - center[1]) - halfSize[1] + rounding;
  const qz: number = Math.abs(z - center[2]) - halfSize[2] + rounding;
  const ox: number = Math.max(qx, 0);
  const oy: number = Math.max(qy, 0);
  const oz: number = Math.max(qz, 0);
  const outside: number = Math.sqrt(ox * ox + oy * oy + oz * oz);
  const inside: number = Math.min(Math.max(qx, qy, qz), 0);
  return outside + inside - rounding;
}

/** Hermite smoothstep from 0 at `edge0` to 1 at `edge1` (either order). */
export function smoothstep(edge0: number, edge1: number, value: number): number {
  const t: number = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
