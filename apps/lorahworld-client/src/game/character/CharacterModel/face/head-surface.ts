import type { DistanceField } from "./sdf";

/**
 * Finding the surface of a head field. The sculpted head is star-shaped
 * around its centre (every ray out of the origin leaves it once), so a
 * vertex is the outermost point along its ray where the field crosses zero.
 */

/** Nothing on a head reaches further than this from its centre. */
export const HEAD_FIELD_MAX_RADIUS: number = 0.85;
const MARCH_STEP: number = 0.03;
/** Refinement steps once the surface is bracketed (false position converges fast on a smooth field). */
const REFINE_STEPS: number = 5;

/**
 * Narrow a bracket `[inside, outside]` (field negative at `inside`,
 * positive at `outside`) along a line onto the field's zero, by the
 * Illinois variant of false position.
 */
function refineRoot(
  sample: (t: number) => number,
  inside: number,
  insideValue: number,
  outside: number,
  outsideValue: number,
): number {
  let a: number = inside;
  let fa: number = insideValue;
  let b: number = outside;
  let fb: number = outsideValue;
  let side: number = 0;
  for (let step = 0; step < REFINE_STEPS; step++) {
    const t: number = fa === fb ? (a + b) / 2 : (a * fb - b * fa) / (fb - fa);
    const ft: number = sample(t);
    if (ft < 0) {
      a = t;
      fa = ft;
      if (side === -1) {
        fb /= 2;
      }
      side = -1;
    } else {
      b = t;
      fb = ft;
      if (side === 1) {
        fa /= 2;
      }
      side = 1;
    }
  }
  return fa === fb ? (a + b) / 2 : (a * fb - b * fa) / (fb - fa);
}

/**
 * How far from the origin, along the unit direction `(dx, dy, dz)`, the
 * field's surface lies: marching in from outside the head to the first
 * point inside it, then refining. Returns 0 if the ray never enters.
 */
export function findSurfaceRadius(
  field: DistanceField,
  dx: number,
  dy: number,
  dz: number,
  maxRadius: number = HEAD_FIELD_MAX_RADIUS,
): number {
  let outside: number = maxRadius;
  let outsideValue: number = field(dx * outside, dy * outside, dz * outside);
  if (outsideValue < 0) {
    // Already inside where the search starts; a caller starting near a
    // neighbouring vertex's surface steps back out to the full reach
    if (maxRadius < HEAD_FIELD_MAX_RADIUS) {
      return findSurfaceRadius(field, dx, dy, dz);
    }
    return maxRadius;
  }
  for (let r = maxRadius - MARCH_STEP; r > 0; r -= MARCH_STEP) {
    const value: number = field(dx * r, dy * r, dz * r);
    if (value < 0) {
      return refineRoot((t) => field(dx * t, dy * t, dz * t), r, value, outside, outsideValue);
    }
    outside = r;
    outsideValue = value;
  }
  return 0;
}

/**
 * The depth (z) of the front of the face at `(x, y)`: the frontmost point
 * there where the field crosses zero. Features drawn on the face (eyes,
 * nose, mouth, brows) are seated from it.
 */
export function findFaceSurfaceZ(field: DistanceField, x: number, y: number): number {
  let outside: number = HEAD_FIELD_MAX_RADIUS;
  let outsideValue: number = field(x, y, outside);
  for (let z = HEAD_FIELD_MAX_RADIUS - MARCH_STEP; z > -HEAD_FIELD_MAX_RADIUS; z -= MARCH_STEP) {
    const value: number = field(x, y, z);
    if (value < 0) {
      return refineRoot((t) => field(x, y, t), z, value, outside, outsideValue);
    }
    outside = z;
    outsideValue = value;
  }
  return 0;
}

const GRADIENT_STEP: number = 0.002;

/** The field's outward unit normal at a point (its normalised gradient). */
export function fieldNormal(
  field: DistanceField,
  x: number,
  y: number,
  z: number,
): [number, number, number] {
  // The tetrahedron technique: four samples instead of central
  // differences' six
  const h: number = GRADIENT_STEP;
  const a: number = field(x + h, y - h, z - h);
  const b: number = field(x - h, y - h, z + h);
  const c: number = field(x - h, y + h, z - h);
  const d: number = field(x + h, y + h, z + h);
  const nx: number = a - b - c + d;
  const ny: number = -a - b + c + d;
  const nz: number = -a + b - c + d;
  const length: number = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
  return [nx / length, ny / length, nz / length];
}
