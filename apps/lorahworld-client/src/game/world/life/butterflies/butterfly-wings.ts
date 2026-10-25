// butterfly-wings.ts
//
// A butterfly drawn as two quads of one instanced mesh: each wing is the
// wing sprite on a quad hinged at the body (x = 0), lying flat out along
// +x with the sprite's top — the forewing — toward the front (+z). The
// right wing turns up about the body's long axis by the flap angle; the
// left is the same quad turned the other way round that axis (by π − the
// angle), which mirrors the sprite without a negative scale (that would
// turn its lighting inside out). Allocates nothing per frame.

import { Euler, Matrix4, PlaneGeometry, Quaternion, Vector3 } from "three";
import type { IButterflySample } from "./butterfly-flight";

/** One wing's span out from the body and its length front to back (world units). */
export const BUTTERFLY_WING_SPAN = 0.16 as const satisfies number;
export const BUTTERFLY_WING_LENGTH = 0.16 as const satisfies number;

let wingGeometry: PlaneGeometry | null = null;

/** The shared wing quad: hinged at x = 0, flat, forewing toward +z. */
export function getButterflyWingGeometry(): PlaneGeometry {
  if (!wingGeometry) {
    wingGeometry = new PlaneGeometry(BUTTERFLY_WING_SPAN, BUTTERFLY_WING_LENGTH);
    // The sprite's top (+y) to the front (+z), lying flat; then out from the hinge
    wingGeometry.rotateX(Math.PI / 2);
    wingGeometry.translate(BUTTERFLY_WING_SPAN / 2, 0, 0);
  }
  return wingGeometry;
}

const FORWARD = new Vector3(0, 0, 1);

export interface IButterflyWingScratch {
  readonly euler: Euler;
  readonly body: Quaternion;
  readonly hinge: Quaternion;
  readonly wing: Quaternion;
  readonly position: Vector3;
  readonly scale: Vector3;
}

export function createButterflyWingScratch(): IButterflyWingScratch {
  return {
    euler: new Euler(0, 0, 0, "YXZ"),
    body: new Quaternion(),
    hinge: new Quaternion(),
    wing: new Quaternion(),
    position: new Vector3(),
    scale: new Vector3(),
  };
}

/**
 * The two wings' instance matrices for a butterfly at `sample`, drawn at
 * `size` (1 full size; less while it fades in or out).
 */
export function writeButterflyWingMatrices(
  sample: IButterflySample,
  size: number,
  scratch: IButterflyWingScratch,
  right: Matrix4,
  left: Matrix4,
): void {
  const { euler, body, hinge, wing, position, scale } = scratch;
  // Nose up is a turn about x that lifts +z, hence the minus
  euler.set(-sample.pitch, sample.yaw, 0);
  body.setFromEuler(euler);
  position.set(sample.x, sample.y, sample.z);
  scale.setScalar(size);
  hinge.setFromAxisAngle(FORWARD, sample.flap);
  wing.multiplyQuaternions(body, hinge);
  right.compose(position, wing, scale);
  hinge.setFromAxisAngle(FORWARD, Math.PI - sample.flap);
  wing.multiplyQuaternions(body, hinge);
  left.compose(position, wing, scale);
}
