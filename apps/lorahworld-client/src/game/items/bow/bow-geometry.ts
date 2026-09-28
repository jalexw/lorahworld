// bow-geometry.ts
//
// The shape of a held bow, as a pure function of how far back the string
// is — so the model, the first-person draw hand and the tests all agree on
// where the tips and the nock are. Bow space follows the held-item
// convention (the grip at the origin, the bow's length along ±Y) with the
// arrow pointing +Z: the limbs arc forward of the string, which lies
// `brace_height` behind the grip at rest and comes back to the nock as the
// bow is drawn, bending the tips back with it.

import type { BowId } from "@lorahworld/common/Archery";

export interface BowModelSpec {
  /** Grip to tip along ±Y, braced and at rest. */
  limb_length: number;
  /** Limb thickness at the grip and at the tip. */
  limb_radius_grip: number;
  limb_radius_tip: number;
  /** Length of the leather-wrapped grip. */
  grip_length: number;
  /** The string's distance behind the grip, braced and at rest. */
  brace_height: number;
  /** How much further back the string comes at full draw. */
  max_pull: number;
  /** How far back the tips bend at full draw (and how far in). */
  tip_flex_back: number;
  tip_flex_in: number;
  wood_color: string;
  wood_shade_color: string;
  grip_color: string;
  string_color: string;
}

/**
 * Each bow's model. The pull is sized to the third-person draw clip, whose
 * hands meet the grip and the nock at full draw (clips/bow-drawing.ts).
 */
export const BOW_MODEL_SPECS: Record<BowId, BowModelSpec> = {
  hunting_bow: {
    limb_length: 0.72,
    limb_radius_grip: 0.04,
    limb_radius_tip: 0.018,
    grip_length: 0.16,
    brace_height: 0.1,
    max_pull: 0.43,
    tip_flex_back: 0.16,
    tip_flex_in: 0.05,
    wood_color: "#8b5a2b",
    wood_shade_color: "#6b4420",
    grip_color: "#4a2f1a",
    string_color: "#efe6cf",
  },
  longbow: {
    limb_length: 0.98,
    limb_radius_grip: 0.042,
    limb_radius_tip: 0.02,
    grip_length: 0.18,
    brace_height: 0.12,
    max_pull: 0.43,
    tip_flex_back: 0.14,
    tip_flex_in: 0.04,
    wood_color: "#c49a5a",
    wood_shade_color: "#9c7640",
    grip_color: "#3b5230",
    string_color: "#f4efe0",
  },
};

/** A point in the bow's Y–Z plane (x is always 0). */
export type TBowPoint = readonly [y: number, z: number];

export interface IBowPose {
  /** The upper limb's points from the grip to the tip (the lower mirrors it). */
  limb: readonly TBowPoint[];
  /** The upper tip (the string's anchor). */
  tip: TBowPoint;
  /** Where the string's middle — and the nocked arrow's end — sits. */
  nock_z: number;
}

/** How many straight pieces a limb is drawn as. */
export const BOW_LIMB_SEGMENTS = 4 as const satisfies number;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * The bow drawn back to `pull` (0 braced, 1 full): each limb is a
 * quadratic curve leaving the grip straight along Y and bending back to
 * its tip, the tips come back (and a little in) as the string is drawn,
 * and the string's middle sits at the nock.
 */
export function computeBowPose(spec: BowModelSpec, pull: number): IBowPose {
  const p: number = clamp01(pull);
  const tip: TBowPoint = [
    spec.limb_length - spec.tip_flex_in * p,
    -(spec.brace_height + spec.tip_flex_back * p),
  ];
  // Control point: straight up out of the grip, so the belly is round
  const control: TBowPoint = [spec.limb_length * 0.55, 0];
  const limb: TBowPoint[] = [];
  for (let index = 0; index <= BOW_LIMB_SEGMENTS; index++) {
    const t: number = index / BOW_LIMB_SEGMENTS;
    // The start point (the grip) is the origin, so its term drops out
    const b: number = 2 * (1 - t) * t;
    const c: number = t * t;
    limb.push([b * control[0] + c * tip[0], b * control[1] + c * tip[1]]);
  }
  return {
    limb,
    tip,
    nock_z: -(spec.brace_height + spec.max_pull * p),
  };
}

/**
 * How a straight piece between two points of the bow's Y–Z plane is drawn
 * with a unit-height cylinder along Y: its midpoint, its length, and the
 * angle about X that lays the cylinder along it.
 */
export function bowSegmentTransform(
  from: TBowPoint,
  to: TBowPoint,
): { position: [number, number, number]; length: number; rotation_x: number } {
  const dy: number = to[0] - from[0];
  const dz: number = to[1] - from[1];
  return {
    position: [0, (from[0] + to[0]) / 2, (from[1] + to[1]) / 2],
    length: Math.hypot(dy, dz),
    // Rotating +Y about X by θ gives (0, cos θ, sin θ)
    rotation_x: Math.atan2(dz, dy),
  };
}
