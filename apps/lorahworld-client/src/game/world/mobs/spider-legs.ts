// spider-legs.ts
//
// The pure half of the spider model (`SpiderModel.tsx`): where its eight
// legs join the body and which way each one reaches, and how they move —
// an alternating tetrapod gait, the way real spiders walk: four legs (the
// first and third on one side, the second and fourth on the other) swing
// forward together while the other four push back, then they trade.
// Measured for a cave spider; the broodmother is the same spider scaled.

/** One leg: where it joins the body and which way it reaches. */
export interface ISpiderLeg {
  /** -1 the spider's left (-x), 1 its right (+x). */
  readonly side: -1 | 1;
  /** Where the leg joins the cephalothorax. */
  readonly attach: readonly [x: number, y: number, z: number];
  /**
   * The leg group's rotation about y, turning its local +x (the way the
   * leg reaches) out to its side and swept toward the front or the back.
   */
  readonly yaw: number;
  /** Its place in the gait cycle: 0 or π (the two tetrapods). */
  readonly phaseOffset: number;
}

/** Height of the cephalothorax the legs hang from. */
export const SPIDER_HIP_HEIGHT = 0.32 as const satisfies number;

/**
 * How far each pair sweeps from straight out sideways, front pair first
 * (radians, positive toward the head).
 */
const LEG_SWEEPS: readonly number[] = [0.95, 0.35, -0.25, -0.85];
/** Where each pair joins along the body, front pair first. */
const LEG_ATTACH_Z: readonly number[] = [0.2, 0.13, 0.06, -0.01];
const LEG_ATTACH_X = 0.12 as const satisfies number;

/** The eight legs, right side first, front to back. */
export const SPIDER_LEGS: readonly ISpiderLeg[] = ([1, -1] as const).flatMap((side) =>
  LEG_SWEEPS.map((sweep, pair): ISpiderLeg => ({
    side,
    attach: [side * LEG_ATTACH_X, SPIDER_HIP_HEIGHT, LEG_ATTACH_Z[pair]!],
    // Local +x out along (side·cos, 0, sin) of the sweep: three.js turns
    // +x toward -z for a positive rotation about y
    yaw: side === 1 ? -sweep : Math.PI + sweep,
    // Right 1 and 3 with left 2 and 4, and the other way about
    phaseOffset: (pair + (side === 1 ? 0 : 1)) % 2 === 0 ? 0 : Math.PI,
  })),
);

/** The knee and foot of a leg, in its own plane (x out from the hip, y up). */
export const SPIDER_KNEE: readonly [x: number, y: number] = [0.3, 0.2];
export const SPIDER_FOOT: readonly [x: number, y: number] = [0.55, -SPIDER_HIP_HEIGHT];

/** How far a leg swings fore and aft (radians) and lifts at a full stride. */
const STRIDE_SWING = 0.35;
const STRIDE_LIFT = 0.3;

export interface ISpiderLegPose {
  /** Added to the leg's yaw: forward (toward the head) and back. */
  readonly swing: number;
  /** Rotation raising the leg off the ground (0 planted). */
  readonly lift: number;
}

/**
 * A leg's pose at a point in the gait cycle: swinging forward through the
 * air on one half (lifted), pushing back along the ground on the other.
 * `amplitude` (0 standing still, 1 a full stride) scales both.
 */
export function spiderLegPose(
  leg: ISpiderLeg,
  phase: number,
  amplitude: number,
): ISpiderLegPose {
  const cycle: number = phase + leg.phaseOffset;
  // Forward is toward the head: a smaller yaw on the right, larger on the left
  const forward: number = Math.cos(cycle) * STRIDE_SWING * amplitude;
  return {
    swing: leg.side === 1 ? -forward : forward,
    lift: Math.max(0, Math.sin(cycle)) * STRIDE_LIFT * amplitude,
  };
}
