import { CircleGeometry, type BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { conformToFace } from "./conform-to-face";
import type { FaceLayout } from "./face-layout";

/**
 * Freckles: a dusting of little brown spots across each cheek, just under
 * the eye and over the top of the blush. How many show is fixed (a
 * hand-placed scatter, mirrored onto the left cheek); the appearance's
 * `freckles` is how strongly they show, applied as the material's opacity
 * (see `Face`), so the geometry is the same for every amount and is built
 * once per face with the rest of the face model.
 */

/** One spot: its offset from just under the eye's centre, and its radius (head space). */
export interface FreckleSpot {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

/**
 * The right cheek's freckles, offset from the point just under the bottom
 * of the eye: two loose, uneven rows across the top of the cheek, the
 * spots of slightly different sizes so they read as freckles rather than
 * a pattern.
 */
export const FRECKLE_SPOTS: readonly FreckleSpot[] = [
  { x: -0.1, y: -0.048, radius: 0.013 },
  { x: -0.052, y: -0.032, radius: 0.015 },
  { x: -0.005, y: -0.042, radius: 0.013 },
  { x: 0.042, y: -0.03, radius: 0.014 },
  { x: -0.075, y: -0.088, radius: 0.014 },
  { x: -0.024, y: -0.082, radius: 0.012 },
  { x: 0.025, y: -0.088, radius: 0.014 },
];
/** How far the freckles float off the skin: over the blush (see `BLUSH_LIFT`). */
export const FRECKLE_LIFT: number = 0.009;
const FRECKLE_SEGMENTS: number = 10;

/** The point just under the right eye the freckles are scattered from. */
export function getFreckleOrigin(layout: FaceLayout): readonly [number, number] {
  return [layout.eyeSocketX, layout.eyeSocketY - layout.eyeReach];
}

/** Both cheeks' freckles, wrapped onto the face. */
export function createFreckleGeometry(layout: FaceLayout): BufferGeometry {
  const [originX, originY] = getFreckleOrigin(layout);
  const spots: BufferGeometry[] = [];
  for (const side of [1, -1] as const) {
    for (const spot of FRECKLE_SPOTS) {
      const disc = new CircleGeometry(spot.radius, FRECKLE_SEGMENTS).translate(0, 0, FRECKLE_LIFT);
      spots.push(
        conformToFace(disc, side * (originX + spot.x), originY + spot.y, layout.surfaceZ),
      );
    }
  }
  const merged = mergeGeometries(spots, false);
  for (const spot of spots) {
    spot.dispose();
  }
  if (!merged) {
    throw new Error("Failed to merge the freckles!");
  }
  return merged;
}
