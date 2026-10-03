// penguin-waddle.ts
//
// The pure half of the penguin's waddle: over each gait cycle the body
// rolls onto one foot and then the other, and the foot it rolls off lifts
// to step. Unit tested beside it; `PenguinModel` reads both every frame.

/** How far the body rolls from side to side at a full waddle (radians). */
export const PENGUIN_WADDLE_MAX_ROLL = 0.22 as const satisfies number;
/** How high a foot lifts off the ground at a full waddle. */
export const PENGUIN_FOOT_MAX_LIFT = 0.05 as const satisfies number;

/**
 * The body's roll about its forward axis (three.js `rotation.z`; positive
 * leans it onto its left foot, at -x) at a point of the gait cycle, scaled
 * by how hard it is waddling (`amplitude`, 0 standing still to 1).
 */
export function penguinWaddleRoll(phase: number, amplitude: number): number {
  return Math.sin(phase) * PENGUIN_WADDLE_MAX_ROLL * amplitude;
}

/**
 * How high the foot on `side` (-1 left, 1 right) is lifted at a point of
 * the gait cycle: the foot the body has rolled off steps, the one it
 * leans on stays planted.
 */
export function penguinFootLift(phase: number, side: -1 | 1, amplitude: number): number {
  return Math.max(0, side * Math.sin(phase)) * PENGUIN_FOOT_MAX_LIFT * amplitude;
}
