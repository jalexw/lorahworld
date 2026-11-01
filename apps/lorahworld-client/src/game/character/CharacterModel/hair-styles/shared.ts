import type { BufferGeometry } from "three";
import {
  constantRadius,
  degrees,
  type HairParting,
  hairWhorl,
  createHairClumpGeometry,
  createSymmetricHairline,
  domedRadius,
  forEachRingDirection,
  HAIR_CAP_RADIUS,
  type Hairline,
  type HairRing,
  type ShellRadius,
} from "../hair-geometry";

/**
 * Pieces more than one hair style is built from.
 */

/** A plain fitted cap with a little volume on top: the base of most cuts. */
export const CAP_RADIUS: ShellRadius = domedRadius(HAIR_CAP_RADIUS, 0.05);

/** Hair combed flat to the head (a buzz cut, a slicked-back tail or bun). */
export const FLAT_RADIUS: ShellRadius = constantRadius(0.735);

/** Hair clipped down to stubble: barely off the scalp. */
export const STUBBLE_RADIUS: number = 0.71;

/**
 * The natural hairline with sideburns: in front of each ear the hair runs
 * down to cheek level in a narrow strip.
 */
export const SIDEBURN_HAIRLINE: Hairline = createSymmetricHairline([
  [0, 52],
  [25, 54],
  [45, 70],
  [60, 92],
  [68, 104],
  [76, 114],
  [86, 114],
  [94, 102],
  [110, 100],
  [130, 108],
  [180, 116],
]);

/**
 * The sideburn hairline for hair combed back off the face: the temples a
 * little further back, so the locks running back past them stay clear of
 * the brows.
 */
export const COMBED_BACK_SIDEBURN_HAIRLINE: Hairline = createSymmetricHairline([
  [0, 52],
  [25, 54],
  [45, 64],
  [60, 88],
  [68, 104],
  [76, 114],
  [86, 114],
  [94, 102],
  [110, 100],
  [130, 108],
  [180, 116],
]);

/**
 * Where a faded cut starts thinning: just below the crown's curve at the
 * sides and back, so the top keeps its length.
 */
export const FADE_START: Hairline = createSymmetricHairline([
  [0, 58],
  [40, 58],
  [60, 62],
  [90, 64],
  [180, 66],
]);

/**
 * The hairline of hair gathered up at the back (a ponytail, a bun): pulled
 * back a touch from the forehead compared with a loose cut.
 */
export const GATHERED_HAIRLINE: Hairline = createSymmetricHairline([
  [0, 55],
  [25, 57],
  [45, 72],
  [60, 92],
  [90, 100],
  [130, 108],
  [180, 114],
]);

/**
 * Hair combed straight back (`drawnBack`): the locks run from the hairline
 * over the head to the nape, lying nearly side by side front to back. The
 * whorl stays on the head, above the point opposite the forehead, so every
 * lock's way to it runs over the top rather than round under the chin.
 */
export const COMBED_BACK: HairParting = hairWhorl(degrees(112), Math.PI);

/** A ring of round curls, each `curlRadius` big. */
export interface CurlRing extends HairRing {
  curlRadius: number;
}

/**
 * Round clumps of hair laid out along `rings`, centred `shellRadius` from
 * the head's centre so they bulge out of the cap they sit on.
 */
export function buildCurlClumps(
  rings: readonly CurlRing[],
  shellRadius: number,
): BufferGeometry[] {
  const parts: BufferGeometry[] = [];
  for (const ring of rings) {
    forEachRingDirection(ring, (direction, _phi, index) => {
      // Alternate the clump size a little so the cluster doesn't read as a
      // regular grid of identical bumps.
      const radius: number = ring.curlRadius * (index % 2 === 0 ? 1 : 0.88);
      parts.push(
        createHairClumpGeometry(direction.multiplyScalar(shellRadius), radius),
      );
    });
  }
  return parts;
}
