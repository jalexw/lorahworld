// limb-segment.ts
//
// Placing a limb between two joints: a cylinder (which three.js builds
// along +y about its middle) stretched from one point to another in a
// limb's own x-y plane — how the spider's jointed legs are drawn. Pure,
// unit tested beside it.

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
