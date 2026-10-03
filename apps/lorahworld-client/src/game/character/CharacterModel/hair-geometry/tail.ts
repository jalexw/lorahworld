import { type BufferGeometry, Vector3 } from "three";
import { mergeHairParts } from "./merge";
import { createHairClumpGeometry } from "./strands";

/**
 * A tail of hair following `points` (a Catmull-Rom spline through them),
 * built from overlapping beads that shrink from `rootRadius` to `tipRadius`.
 */
export function createHairTailGeometry(
  points: readonly Vector3[],
  rootRadius: number,
  tipRadius: number,
  beads: number = 10,
): BufferGeometry {
  return createShapedHairTailGeometry(
    points,
    (t: number): number => rootRadius + (tipRadius - rootRadius) * t,
    beads,
  );
}

/**
 * A tail of beads along `points` whose radius at `t` (0 at the root, 1 at
 * the tip) is `radius(t)` — for a tail that puffs out past its tie before
 * tapering, or a lock that thins to a wisp.
 */
export function createShapedHairTailGeometry(
  points: readonly Vector3[],
  radius: (t: number) => number,
  beads: number = 10,
): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const curve = sampleHairCurve(points);
  for (let index = 0; index < beads; index++) {
    const t: number = beads > 1 ? index / (beads - 1) : 0;
    parts.push(createHairClumpGeometry(curve(t), radius(t), 8));
  }
  return mergeHairParts(parts);
}

/**
 * A uniform Catmull-Rom spline through `points`, sampled by `t` in [0, 1]:
 * the path of a tail, a lock or a braid.
 */
export function sampleHairCurve(points: readonly Vector3[]): (t: number) => Vector3 {
  if (points.length < 2) {
    throw new Error("A hair tail needs at least two points!");
  }
  const segments: number = points.length - 1;

  return function sample(t: number): Vector3 {
    const scaled: number = Math.min(Math.max(t, 0), 1) * segments;
    const segment: number = Math.min(Math.floor(scaled), segments - 1);
    const local: number = scaled - segment;

    const p0: Vector3 = points[Math.max(0, segment - 1)] as Vector3;
    const p1: Vector3 = points[segment] as Vector3;
    const p2: Vector3 = points[segment + 1] as Vector3;
    const p3: Vector3 = points[Math.min(points.length - 1, segment + 2)] as Vector3;

    const t2: number = local * local;
    const t3: number = t2 * local;

    const result = new Vector3();
    for (const axis of ["x", "y", "z"] as const) {
      result[axis] =
        0.5 *
        (2 * p1[axis] +
          (-p0[axis] + p2[axis]) * local +
          (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * t2 +
          (-p0[axis] + 3 * p1[axis] - 3 * p2[axis] + p3[axis]) * t3);
    }
    return result;
  };
}
