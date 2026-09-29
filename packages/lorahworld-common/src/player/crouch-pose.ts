import type { IPlayerModelShape } from "./IPlayerModelShape";

/**
 * The crouch pose the character rig squats into, as the angles the crouch
 * animation clips are authored with (radians, see the client's
 * `clips/crouching.ts`): the thigh swings forward, the shin folds back,
 * and the torso leans forward. How far the hips — and with them the eyes —
 * drop is *derived* from these angles and the rig's own leg lengths, so a
 * rig style with shorter legs squats proportionally lower and its feet
 * stay on the ground.
 */
export const CROUCH_THIGH_ROTATION_RADIANS = -1.1 as const satisfies number;
/** The lower leg's rotation at the knee (its world angle is this plus the thigh's). */
export const CROUCH_KNEE_BEND_RADIANS = 1.85 as const satisfies number;
export const CROUCH_TORSO_LEAN_RADIANS = 0.32 as const satisfies number;

/**
 * How high the ankle ends up above its resting height when the leg is bent
 * with the hip left in place: the thigh rotated by `thighRotation` at the
 * hip (negative swings it forward, as the clips do) and the lower leg by
 * `kneeBend` at the knee, so the shin's world angle is the sum of the two.
 */
export function getBentLegAnkleRise(
  shape: IPlayerModelShape,
  thighRotation: number,
  kneeBend: number,
): number {
  const femur: number = shape.hipLeft.y - shape.kneeLeft.y;
  const shin: number = shape.kneeLeft.y - shape.ankleLeft.y;
  const shinAngle: number = thighRotation + kneeBend;
  return (
    femur + shin - femur * Math.cos(thighRotation) - shin * Math.cos(shinAngle)
  );
}

/**
 * How far the crouch drops the hips (a positive distance), so the bent legs
 * land the feet exactly back on the ground: the clips' torso and leg
 * position tracks take this off.
 */
export function getCrouchHipDrop(
  shape: IPlayerModelShape,
  thighRotation: number = CROUCH_THIGH_ROTATION_RADIANS,
  kneeBend: number = CROUCH_KNEE_BEND_RADIANS,
): number {
  return getBentLegAnkleRise(shape, thighRotation, kneeBend);
}

/**
 * How far the crouch takes the eyes down: the hip drop plus what the torso
 * lean takes off the height of the head above the hips. The first-person
 * camera sinks by this while the player crouches.
 */
export function getCrouchEyeDrop(shape: IPlayerModelShape): number {
  const eyesAboveHips: number = shape.eyes.y - shape.torsoBottom.y;
  return (
    getCrouchHipDrop(shape) +
    eyesAboveHips * (1 - Math.cos(CROUCH_TORSO_LEAN_RADIANS))
  );
}

/**
 * How far the crouch takes the top of the head down, the same way as the
 * eyes: the hip drop plus what the torso lean takes off the head's height
 * above the hips. A crouching character's collision body is this much
 * shorter (see `getPlayerCollisionBody`).
 */
export function getCrouchHeadTopDrop(shape: IPlayerModelShape): number {
  const topAboveHips: number = shape.top.y - shape.torsoBottom.y;
  return (
    getCrouchHipDrop(shape) +
    topAboveHips * (1 - Math.cos(CROUCH_TORSO_LEAN_RADIANS))
  );
}
