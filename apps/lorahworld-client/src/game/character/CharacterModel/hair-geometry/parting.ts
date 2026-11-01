import { Vector3 } from "three";
import { degrees, headDirection, signedAngleFromFace } from "./head-space";

/**
 * Where a style's locks grow from: a parting running over the top of the
 * head from `front` back to `back`, the hair falling away from it on both
 * sides — or, with both ends at one point, a whorl the hair radiates from.
 * Points are `[theta, phi]` on the head (radians: polar angle down from
 * the top, azimuth from the face toward the character's right).
 */
export interface HairParting {
  readonly front: readonly [theta: number, phi: number];
  readonly back: readonly [theta: number, phi: number];
  /**
   * How hard the hair on the character's left of the parting is swept
   * across the forehead (1 = straight off the parting): above 1, the locks
   * that end round the front all grow from the front of the parting, so
   * they sweep across the forehead in one fringe rather than falling
   * straight down from it. The right side's `sweepRight` likewise.
   */
  readonly sweepLeft?: number;
  readonly sweepRight?: number;
}

/** A whorl: every lock radiates from one point. */
export function hairWhorl(theta: number, phi: number): HairParting {
  return { front: [theta, phi], back: [theta, phi] };
}

/** Hair radiating from the crown, a little behind the top of the head: a plain cut. */
export const CROWN_WHORL: HairParting = hairWhorl(degrees(22), Math.PI);

/** Parted down the middle, from the front of the head back to the crown. */
export const CENTRE_PARTING: HairParting = {
  front: [degrees(30), 0],
  back: [degrees(22), Math.PI],
};

/**
 * The unit direction `t` of the way along the great circle from `from` to
 * `to` (both unit vectors).
 */
export function slerpDirections(from: Vector3, to: Vector3, t: number): Vector3 {
  const cos: number = Math.min(1, Math.max(-1, from.dot(to)));
  const angle: number = Math.acos(cos);
  if (angle < 1e-5) {
    return from.clone();
  }
  const sin: number = Math.sin(angle);
  return from
    .clone()
    .multiplyScalar(Math.sin((1 - t) * angle) / sin)
    .addScaledVector(to, Math.sin(t * angle) / sin)
    .normalize();
}

/**
 * How far along the parting (0 at its front, 1 at its back) a lock that
 * ends at azimuth `phi` grows from: the locks either side of the front of
 * the parting grow from its front, and the further round the head a lock
 * ends, the further back along the parting it starts, until the locks down
 * the back of the head grow from its back end.
 */
export function partingFraction(parting: HairParting, phi: number): number {
  const front: number = signedAngleFromFace(parting.front[1]);
  const end: number = signedAngleFromFace(phi);
  const left: boolean = end <= front;
  const fraction: number = Math.min(
    1,
    Math.max(0, left ? (front - end) / (front + Math.PI) : (end - front) / (Math.PI - front)),
  );
  return Math.pow(fraction, (left ? parting.sweepLeft : parting.sweepRight) ?? 1);
}

/** The unit direction a lock ending at azimuth `phi` grows from. */
export function partingRoot(parting: HairParting, phi: number): Vector3 {
  const front: Vector3 = headDirection(parting.front[0], parting.front[1]);
  const back: Vector3 = headDirection(parting.back[0], parting.back[1]);
  return slerpDirections(front, back, partingFraction(parting, phi));
}
