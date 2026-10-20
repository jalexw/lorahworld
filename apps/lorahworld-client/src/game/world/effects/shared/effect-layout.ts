// effect-layout.ts
//
// Where the pieces of an effect sit: points evenly round a ring, points
// scattered through a disc, and the transform that lays a unit piece
// (a cylinder or a box standing along +Y) between two points — used by the
// flames of an eruption, the spikes of a frost ring, a lightning bolt's
// segments and the motes round a body.

import { Quaternion, Vector3, type Object3D } from "three";

export type TPoint2 = [number, number];
export type TPoint3 = [number, number, number];

/** `count` points evenly round a circle of `radius` in the XZ plane, starting at `phase` radians. */
export function ringPoints(count: number, radius: number, phase: number = 0): TPoint2[] {
  return Array.from({ length: Math.max(0, count) }, (_, index): TPoint2 => {
    const angle: number = phase + (index / count) * Math.PI * 2;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
}

/**
 * `count` points scattered evenly by area through a disc (or the annulus
 * between `min_radius` and `radius`) in the XZ plane, dealt by `random`.
 */
export function scatterInDisc(
  random: () => number,
  count: number,
  radius: number,
  min_radius: number = 0,
): TPoint2[] {
  const inner: number = Math.min(min_radius, radius);
  return Array.from({ length: Math.max(0, count) }, (): TPoint2 => {
    const angle: number = random() * Math.PI * 2;
    // sqrt keeps the points evenly spread by area rather than bunched in the middle
    const distance: number = Math.sqrt(
      inner * inner + random() * (radius * radius - inner * inner),
    );
    return [Math.cos(angle) * distance, Math.sin(angle) * distance];
  });
}

const UP = new Vector3(0, 1, 0);
const SEGMENT_FROM = new Vector3();
const SEGMENT_DIRECTION = new Vector3();
const SEGMENT_TURN = new Quaternion();

/**
 * Lay a unit piece that stands along +Y (a cylinder or box of height 1)
 * from `a` to `b`: centred between them, turned along them and stretched to
 * their distance, `thickness` across.
 */
export function placeSegment(
  object: Object3D,
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  thickness: number,
): void {
  SEGMENT_FROM.set(a[0], a[1], a[2]);
  SEGMENT_DIRECTION.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const length: number = SEGMENT_DIRECTION.length();
  object.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  if (length > 0) {
    object.quaternion.copy(SEGMENT_TURN.setFromUnitVectors(UP, SEGMENT_DIRECTION.divideScalar(length)));
  }
  object.scale.set(thickness, Math.max(length, 1e-4), thickness);
}
