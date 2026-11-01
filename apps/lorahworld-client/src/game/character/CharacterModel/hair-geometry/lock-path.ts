import { Vector3 } from "three";
import { angleFromFace, HEAD_RADIUS, headDirection, horizontalDirection } from "./head-space";
import type { Hairline, ShellRadius } from "./hairline";
import { type HairParting, partingRoot, slerpDirections } from "./parting";
import { smoothRamp } from "./shade";

/**
 * Long hair: the locks round the sides and back of the head do not stop at
 * the hairline but keep falling, to `bottomY`, `bottomRadius` from the
 * head's axis — like `createHairSkirtGeometry`'s slab, but as locks.
 */
export interface HairLockCurtain {
  /** Locks ending at least this far from the face (radians) keep falling. */
  readonly fromFace: number;
  /** Height the locks fall to, per azimuth (head space). */
  readonly bottomY: (phi: number) => number;
  /** How far from the head's axis they end, per azimuth. */
  readonly bottomRadius: (phi: number) => number;
  /** How far the hair bows outward halfway down, draping over the neck. */
  readonly bulge?: number;
  /** How far the ends turn in under, toward the axis. */
  readonly curl?: number;
}

/** Where a set of locks lies: over the scalp to the hairline, maybe on down. */
export interface HairLockPath {
  /** The outside of the hair over the scalp. */
  readonly radius: ShellRadius;
  readonly hairline: Hairline;
  readonly parting: HairParting;
  /** The locks' thickness (their centre lies half of it under `radius`). */
  readonly thickness: number;
  readonly curtain?: HairLockCurtain;
}

/** How far off the parting a lock's root sits, as a share of its way to the hairline. */
const ROOT_SHIFT: number = 0.012;

/** Nothing of a lock's centre line dips nearer the head's centre than this. */
export const LOCK_MIN_RADIUS: number = 0.705;

/** Whether the lock ending at `phi` keeps falling past the hairline. */
export function lockHangs(path: HairLockPath, phi: number): boolean {
  return path.curtain !== undefined && angleFromFace(phi) >= path.curtain.fromFace;
}

/** The thinnest a lock gets, where a cut fades to stubble. */
const STUBBLE_LOCK_THICKNESS: number = 0.012;

function directionAngles(direction: Vector3): [theta: number, phi: number] {
  return [Math.acos(Math.min(1, Math.max(-1, direction.y))), Math.atan2(direction.x, direction.z)];
}

/**
 * How thick the locks are over a point of the scalp (a unit direction):
 * the style's thickness, thinned where the hair lies close to the head —
 * a faded cut's locks thin to stubble down the sides.
 */
export function lockThicknessAt(path: HairLockPath, direction: Vector3): number {
  const [theta, phi] = directionAngles(direction);
  const room: number = (path.radius(theta, phi) - HEAD_RADIUS) * 1.6;
  return Math.min(path.thickness, Math.max(STUBBLE_LOCK_THICKNESS, room));
}

/** Whether a direction on the head is inside the hairline (where hair grows). */
export function isInsideHairline(path: HairLockPath, direction: Vector3): boolean {
  const [theta, phi] = directionAngles(direction);
  return theta <= path.hairline(phi) + 1e-6;
}

/**
 * Where along its way over the scalp (`s`, see `lockPoint`) a lock first
 * lies inside the hairline: 0 for a lock growing from a parting on the
 * head, later for one whose whorl lies outside it — hair combed straight
 * back from a whorl under the nape only shows where it crosses the scalp.
 */
export function lockStart(path: HairLockPath, phi: number): number {
  const inside = (s: number): boolean =>
    isInsideHairline(path, lockPoint(path, phi, s).normalize());
  if (inside(0)) {
    return 0;
  }
  let outside: number = 0;
  let within: number = 1;
  for (let step = 0; step < 18; step++) {
    const middle: number = (outside + within) / 2;
    if (inside(middle)) {
      within = middle;
    } else {
      outside = middle;
    }
  }
  return Math.min(0.9, within);
}

/** The scalp's outside under a lock's centre line, at a direction on the head. */
function scalpRadius(path: HairLockPath, direction: Vector3, lift: number): number {
  const [theta, phi] = directionAngles(direction);
  const centre: number = path.radius(theta, phi) - lockThicknessAt(path, direction) / 2;
  return Math.max(LOCK_MIN_RADIUS, centre + lift);
}

/**
 * A point on the centre line of the lock that ends (at the hairline) at
 * azimuth `phi`: `s` runs 0 → 1 from its root on the parting over the
 * scalp to the hairline, and — for a lock that hangs — 1 → 2 on down to
 * its end. `lift` raises the lock off the hair beneath it (an outer
 * layer), `lengthScale` stretches how far it falls, and `reach` how far
 * over the scalp a short lock runs (a little more or less than to the
 * hairline, so the locks' tips make a ragged edge rather than a ruled one).
 */
export function lockPoint(
  path: HairLockPath,
  phi: number,
  s: number,
  lift: number = 0,
  lengthScale: number = 1,
  reach: number = 1,
): Vector3 {
  const end: Vector3 = headDirection(path.hairline(phi), phi);
  if (s <= 1 || !path.curtain) {
    const root: Vector3 = slerpDirections(partingRoot(path.parting, phi), end, ROOT_SHIFT);
    const direction: Vector3 = slerpDirections(root, end, Math.min(1, s) * reach);
    return direction.multiplyScalar(scalpRadius(path, direction, lift));
  }
  const curtain: HairLockCurtain = path.curtain;
  const u: number = Math.min(1, s - 1);
  const top: Vector3 = end.clone().multiplyScalar(scalpRadius(path, end, lift));
  const bottom: Vector3 = horizontalDirection(phi)
    .multiplyScalar(curtain.bottomRadius(phi) + lift)
    .setY(top.y + (curtain.bottomY(phi) - top.y) * lengthScale);
  const point: Vector3 = top.lerp(bottom, u);
  const horizontal: number = Math.max(1e-6, Math.hypot(point.x, point.z));
  const bulge: number = (curtain.bulge ?? 0) * Math.sin(Math.PI * u);
  const curl: number = (curtain.curl ?? 0) * smoothRamp(u, 0.82, 1);
  const swell: number = (horizontal + bulge - curl) / horizontal;
  return new Vector3(point.x * swell, point.y, point.z * swell);
}
