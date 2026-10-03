// limb-segment.ts
//
// Placing a limb between two joints: a cylinder (which three.js builds
// along +y about its middle) stretched from one point to another in a
// limb's own x-y plane — how the spider's jointed legs are drawn — or in
// an animal's side view (its y-z plane). Pure, unit tested beside it.

export interface ILimbSegment {
  /** The segment's middle: where the cylinder is centred. */
  readonly position: readonly [x: number, y: number, z: number];
  /** Rotation about z that lays the cylinder's +y along the segment. */
  readonly rotationZ: number;
  readonly length: number;
}

/** The cylinder transform spanning `from` → `to`, both in the x-y plane. */
export function limbSegmentBetween(
  from: readonly [x: number, y: number],
  to: readonly [x: number, y: number],
): ILimbSegment {
  const dx: number = to[0] - from[0];
  const dy: number = to[1] - from[1];
  return {
    position: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0],
    rotationZ: Math.atan2(dy, dx) - Math.PI / 2,
    length: Math.hypot(dx, dy),
  };
}

/**
 * A segment in an animal's side view: its y-z plane, the animal facing
 * +z — how the camel's neck and the goat's horns are bent.
 */
export interface ISideViewSegment {
  /** The segment's middle: where the cylinder is centred. */
  readonly position: readonly [x: number, y: number, z: number];
  /** Rotation about x that lays the cylinder's +y along the segment. */
  readonly rotationX: number;
  readonly length: number;
}

/** The cylinder transform spanning `from` → `to`, both given as [y, z]. */
export function sideViewSegmentBetween(
  from: readonly [y: number, z: number],
  to: readonly [y: number, z: number],
): ISideViewSegment {
  const dy: number = to[0] - from[0];
  const dz: number = to[1] - from[1];
  return {
    position: [0, (from[0] + to[0]) / 2, (from[1] + to[1]) / 2],
    rotationX: Math.atan2(dz, dy),
    length: Math.hypot(dy, dz),
  };
}
