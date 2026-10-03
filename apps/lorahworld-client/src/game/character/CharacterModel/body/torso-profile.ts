/**
 * The torso's silhouette as data: cross sections ("rings") stacked from the
 * crotch to the base of the neck, each a rounded, slightly squared ellipse
 * with its own half-width, depths to the front and to the back, and a
 * forward shift. A smooth body is lofted through them (see
 * `torso-geometry.ts`), so the hips flare, the waist pinches, the chest (or
 * bust) fills out and the shoulders slope down from the neck instead of the
 * stacked cylinders the torso used to be.
 *
 * Heights are measured up from the hip joints (the torso group's origin).
 */

import type { BodyType, IPlayerModelShape } from "@lorahworld/common/player";

/** Everything a torso's shape is built from, in rig units. */
export interface TorsoShapeInput {
  /** Hip joints to the base of the neck. */
  readonly length: number;
  readonly hips: number;
  readonly waist: number;
  readonly chest: number;
  /** Front-to-back depth as a share of width. */
  readonly depth: number;
  /** How far a bust stands forward (0 for none). */
  readonly bust: number;
  /** The shoulder line's half-width as a share of the shoulder joints' spread. */
  readonly shoulderWidth: number;
  /** How much of the shoulder line's width is kept rising toward the neck. */
  readonly shoulderSquareness: number;
  /** How far the seat stands out behind, as a share of the thighs' radius. */
  readonly seat: number;
  /** How far below the hip joints the crotch sits, as a share of the thighs' radius. */
  readonly crotch: number;
  /** The shoulder joints' distance from the centre line, and drop below the neck. */
  readonly shoulderX: number;
  readonly shoulderDrop: number;
  readonly neckRadius: number;
  /** The thighs' radius where they meet the hips. */
  readonly thighRadius: number;
  /** The hip joints' distance from the centre line. */
  readonly hipJointX: number;
}

/** The torso shape of a rig for a body type, read off its joints and proportions. */
export function createTorsoShapeInput(
  shape: IPlayerModelShape,
  bodyType: BodyType,
): TorsoShapeInput {
  const { rig } = shape;
  const profile = rig.torso.profile[bodyType];
  return {
    length: shape.torsoTop.y - shape.torsoBottom.y,
    hips: profile.hips,
    waist: profile.waist,
    chest: profile.chest,
    depth: profile.depth,
    bust: profile.bust,
    shoulderWidth: profile.shoulderWidth,
    shoulderSquareness: profile.shoulderSquareness,
    seat: profile.seat,
    crotch: profile.crotch,
    shoulderX: shape.shoulderRight.x,
    shoulderDrop: rig.joints.shoulderDistanceBelowTorsoTop,
    neckRadius: rig.neck.radius[bodyType],
    thighRadius: rig.legs.thigh.top,
    hipJointX: shape.hipRight.x,
  };
}

/** One cross section of the torso. */
export interface TorsoRing {
  readonly y: number;
  readonly halfWidth: number;
  /** How far the front reaches forward of the ring's centre. */
  readonly front: number;
  /** How far the back reaches behind it. */
  readonly back: number;
  /** The ring's centre's forward shift. */
  readonly z: number;
}

/** The torso's key cross sections, bottom to top. */
export function createTorsoRings(input: TorsoShapeInput): TorsoRing[] {
  const { length, waist, chest, depth, bust, shoulderX, shoulderDrop, neckRadius } = input;
  // The hips flare over the tops of the thighs, so a thigh never bulges
  // out of the side of the trousers...
  const thighOuter: number = input.hipJointX + input.thighRadius;
  const hips: number = Math.max(input.hips, thighOuter * 1.02);
  const shoulderY: number = length - shoulderDrop;
  const ring = (
    y: number,
    halfWidth: number,
    front: number,
    back: number,
    z: number = 0,
  ): TorsoRing => ({ y, halfWidth, front, back, z });
  const shoulderWidth: number = Math.max(chest, shoulderX * input.shoulderWidth);
  // Square shoulders keep their width up to the neck; sloping ones fall away
  const squareness: number = input.shoulderSquareness;
  const thigh: number = input.thighRadius;
  return [
    // ...and below the hip joints the pelvis tucks in *between* the thighs
    // (inside their outer edges) rather than rounding out under them like
    // a nappy: the crotch, then the seat's lower curve
    ring(-thigh * input.crotch, input.hipJointX * 0.55, thigh * 0.7, thigh * 0.8),
    ring(-thigh * input.crotch * 0.56, input.hipJointX * 0.95, thigh * 1.05, thigh * input.seat, -0.01),
    ring(0, thighOuter * 0.98, hips * depth * 0.82, hips * depth * 1.02, -0.01),
    ring(length * 0.12, hips, hips * depth * 0.88, hips * depth * 1.04, -0.01),
    ring(length * 0.28, (hips + waist) / 2, waist * depth * 1.02, waist * depth * 1.0),
    ring(length * 0.44, waist, waist * depth * 1.02, waist * depth),
    ring(length * 0.6, waist + (chest - waist) * 0.7, chest * depth + bust * 0.4, chest * depth * 0.95),
    ring(length * 0.72, chest, chest * depth + bust, chest * depth, bust * 0.15),
    ring(shoulderY - shoulderDrop * 0.1, shoulderWidth, chest * depth * 0.92, chest * depth * 0.95),
    // The shoulders slope in to the neck
    ring(shoulderY + shoulderDrop * 0.55, shoulderWidth * squareness, chest * depth * 0.72, chest * depth * 0.8),
    ring(length - 0.01, neckRadius * 1.6, neckRadius * 1.15, neckRadius * 1.25),
    ring(length + 0.03, neckRadius * 1.05, neckRadius * 0.95, neckRadius),
  ];
}

/** Catmull-Rom interpolation through `values` at fractional `index`. */
function catmullRom(values: readonly number[], index: number): number {
  const i: number = Math.max(0, Math.min(values.length - 2, Math.floor(index)));
  const t: number = index - i;
  const p0: number = values[Math.max(0, i - 1)]!;
  const p1: number = values[i]!;
  const p2: number = values[i + 1]!;
  const p3: number = values[Math.min(values.length - 1, i + 2)]!;
  const t2: number = t * t;
  const t3: number = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

/**
 * The torso's cross section at height `y`, interpolated smoothly between
 * its key rings (and held at the end rings beyond them).
 */
export function torsoRingAt(rings: readonly TorsoRing[], y: number): TorsoRing {
  const first: TorsoRing = rings[0]!;
  const last: TorsoRing = rings[rings.length - 1]!;
  if (y <= first.y) {
    return { ...first, y };
  }
  if (y >= last.y) {
    return { ...last, y };
  }
  let index: number = 0;
  while (index < rings.length - 2 && rings[index + 1]!.y < y) {
    index++;
  }
  const below: TorsoRing = rings[index]!;
  const above: TorsoRing = rings[index + 1]!;
  const at: number = index + (y - below.y) / (above.y - below.y);
  const along = (pick: (ring: TorsoRing) => number): number =>
    Math.max(0.001, catmullRom(rings.map(pick), at));
  return {
    y,
    halfWidth: along((r) => r.halfWidth),
    front: along((r) => r.front),
    back: along((r) => r.back),
    z: catmullRom(rings.map((r) => r.z), at),
  };
}
