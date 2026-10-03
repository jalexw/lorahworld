import { sphereFeature, type HeadFeature } from "./head-features";
import { findSurfaceRadius } from "./head-surface";
import type { DistanceField, Vec3 } from "./sdf";

/**
 * The cheeks, as features of the head: a cheekbone on each side, the full
 * lower cheeks of a soft face, and the hollows under high cheekbones — all
 * dialled by the appearance's `cheekbones` (0 = soft, full cheeks; 1 =
 * high, sculpted cheekbones over hollows). Each is seated on the skull's
 * own surface, so they sit right on any chin style.
 */

const CHEEKBONE_RADIUS: number = 0.15;
const CHEEKBONE_BLEND: number = 0.13;
/** The cheekbones' direction from the head's centre (right side). */
export const CHEEKBONE_DIRECTION: Vec3 = normalize([0.6, -0.02, 0.8]);
/**
 * The full lower cheeks of a soft face — round and chubby, the heart of a
 * cute face — and the hollows under high cheekbones.
 */
const CHEEK_RADIUS: number = 0.21;
export const CHEEK_DIRECTION: Vec3 = normalize([0.56, -0.4, 0.72]);
const CHEEK_BLEND: number = 0.16;

function normalize(vector: Vec3): Vec3 {
  const length: number = Math.hypot(vector[0], vector[1], vector[2]);
  return [vector[0] / length, vector[1] / length, vector[2] / length];
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

/** A sphere sitting `offset` out from the surface of `field` along `direction`. */
function surfaceSphere(
  field: DistanceField,
  direction: Vec3,
  radius: number,
  offset: number,
): { center: Vec3; radius: number } {
  const surface: number = findSurfaceRadius(field, direction[0], direction[1], direction[2]);
  const distance: number = surface + offset;
  return {
    center: [direction[0] * distance, direction[1] * distance, direction[2] * distance],
    radius,
  };
}

/** Mirror a right-side direction onto the left. */
function mirrored(direction: Vec3): Vec3 {
  return [-direction[0], direction[1], direction[2]];
}

/** The cheek features for a skull and a cheekbone setting in [0, 1]. */
export function createCheekFeatures(skull: DistanceField, cheekbonesSetting: number): HeadFeature[] {
  const cheekbones: number = Math.min(1, Math.max(0, cheekbonesSetting));

  const cheekbone = surfaceSphere(
    skull,
    CHEEKBONE_DIRECTION,
    CHEEKBONE_RADIUS,
    -CHEEKBONE_RADIUS + lerp(-0.025, 0.03, cheekbones),
  );
  const softCheek = surfaceSphere(
    skull,
    CHEEK_DIRECTION,
    CHEEK_RADIUS,
    -CHEEK_RADIUS + lerp(0.06, -0.06, cheekbones),
  );
  // Out of reach of the blend when the cheekbones are soft; dipping into
  // the cheek as they sharpen
  const hollow = surfaceSphere(
    skull,
    CHEEK_DIRECTION,
    CHEEK_RADIUS,
    CHEEK_RADIUS + lerp(CHEEK_BLEND, 0.005, cheekbones),
  );
  const leftCheekbone: Vec3 = mirrored(cheekbone.center);
  const leftSoftCheek: Vec3 = mirrored(softCheek.center);
  const leftHollow: Vec3 = mirrored(hollow.center);

  return [
    sphereFeature("add", cheekbone.center, CHEEKBONE_RADIUS, CHEEKBONE_BLEND),
    sphereFeature("add", leftCheekbone, CHEEKBONE_RADIUS, CHEEKBONE_BLEND),
    sphereFeature("add", softCheek.center, CHEEK_RADIUS, CHEEK_BLEND),
    sphereFeature("add", leftSoftCheek, CHEEK_RADIUS, CHEEK_BLEND),
    sphereFeature("carve", hollow.center, CHEEK_RADIUS, CHEEK_BLEND),
    sphereFeature("carve", leftHollow, CHEEK_RADIUS, CHEEK_BLEND),
  ];
}
