import type { ItemTypeId } from "@lorahworld/common/Inventory";
import { getHeldItemGrip } from "./HeldItemGrip";

/**
 * The third-person "carry pose": how the weapon arm is held out to carry
 * the equipped item, on top of whatever the movement animation is doing
 * (see {@link HeldItemGrip}). The rig composes it through two unanimated
 * groups the animation clips never touch — one around the animated shoulder
 * group, one around the animated elbow group — and counter-rotates the item
 * at the hand so the item keeps its configured forward tilt however far the
 * arm is raised. The same two groups take back most of the stride's arm
 * swing for a long item (the grip's `arm_swing_damping`), so the arm holds
 * a sword steady rather than swinging it back through the shoulder.
 *
 * Kept free of three.js and React so the pose maths can be unit tested;
 * `useHeldItemCarryPose` applies it every frame.
 */

/**
 * Time constant (seconds) of the ease toward a new carry pose — swapping to
 * a staff raises the arm over roughly the draw half of the pocket swap, and
 * the pose gives way to a swing or a jump about as fast as the clip
 * crossfade.
 */
export const HELD_ITEM_CARRY_POSE_EASE_SECONDS = 0.12;

export interface HeldItemCarryPose {
  /** Rotation about X of the group around the animated shoulder group. */
  shoulderRotationX: number;
  /** Rotation about X of the group around the animated elbow group. */
  elbowRotationX: number;
  /**
   * Rotation about X of the group at the hand holding the item, undoing the
   * two above so the item's tilt stays what its grip configures.
   */
  itemRotationX: number;
  /**
   * How much of the animation's own swing at the shoulder and elbow the
   * two carry groups take back (the grip's `arm_swing_damping`, scaled
   * like the rest of the pose) — see {@link getCarriedArmRotations}.
   */
  swingDamping: number;
}

/** The pose with the arm hanging as the animation left it. */
export const NEUTRAL_HELD_ITEM_CARRY_POSE: HeldItemCarryPose = {
  shoulderRotationX: 0,
  elbowRotationX: 0,
  itemRotationX: 0,
  swingDamping: 0,
};

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * The carry pose to settle into for `item_type_id` (nothing in hand → the
 * neutral pose) scaled by `weight`, the animation's share of clips that keep
 * the carry pose (1 while idling or walking, 0 mid-swing).
 *
 * Sign conventions match the animation clips: the character faces +Z and a
 * negative rotation about X swings a hanging limb forward, so a raise of `r`
 * is a rotation of `-r`; the item is rotated back by the raise (`+r`) at the
 * hand.
 */
export function getHeldItemCarryPoseTarget(
  item_type_id: ItemTypeId | null,
  weight: number,
): HeldItemCarryPose {
  if (item_type_id === null) {
    return NEUTRAL_HELD_ITEM_CARRY_POSE;
  }
  const grip = getHeldItemGrip(item_type_id);
  const w: number = clamp01(weight);
  const shoulder: number = grip.shoulder_raise_radians * w;
  const elbow: number = grip.elbow_bend_radians * w;
  // `0 - x` rather than `-x`, so a zero raise is +0 and compares equal to
  // the neutral pose
  return {
    shoulderRotationX: 0 - shoulder,
    elbowRotationX: 0 - elbow,
    itemRotationX: shoulder + elbow,
    swingDamping: grip.arm_swing_damping * w,
  };
}

/** The rotations about X the three carry groups take this frame. */
export interface ICarriedArmRotations {
  shoulderX: number;
  elbowX: number;
  itemX: number;
}

/**
 * The carry groups' rotations for this frame, given the pose and the swing
 * the animation has just put on the arm (`clipShoulderX`, `clipElbowX`: the
 * animated shoulder and elbow groups' rotation about X). The carry groups
 * wrap the animated ones, so a rotation of `-d·clip` on the wrapper takes
 * back `d` of the clip's swing — the arm ends up at `carry + (1 - d)·clip`
 * — while the item keeps only the carry undone at the hand, so it sways
 * with whatever swing is left. Pure, so the composition is unit tested.
 */
export function getCarriedArmRotations(
  pose: HeldItemCarryPose,
  clipShoulderX: number,
  clipElbowX: number,
): ICarriedArmRotations {
  return {
    shoulderX: pose.shoulderRotationX - pose.swingDamping * clipShoulderX,
    elbowX: pose.elbowRotationX - pose.swingDamping * clipElbowX,
    itemX: pose.itemRotationX,
  };
}

/**
 * One frame of exponential easing from `current` toward `target`: the pose
 * covers `1 - e^(-dt/τ)` of the remaining distance each frame, so it settles
 * smoothly at any frame rate and snaps exactly onto the target once close.
 */
export function easeHeldItemCarryPose(
  current: HeldItemCarryPose,
  target: HeldItemCarryPose,
  deltaSeconds: number,
): HeldItemCarryPose {
  const t: number =
    deltaSeconds <= 0
      ? 0
      : 1 - Math.exp(-deltaSeconds / HELD_ITEM_CARRY_POSE_EASE_SECONDS);
  const ease = (from: number, to: number): number => {
    const next: number = from + (to - from) * t;
    // Settle exactly rather than creeping toward the target forever
    return Math.abs(to - next) < 1e-4 ? to : next;
  };
  return {
    shoulderRotationX: ease(
      current.shoulderRotationX,
      target.shoulderRotationX,
    ),
    elbowRotationX: ease(current.elbowRotationX, target.elbowRotationX),
    itemRotationX: ease(current.itemRotationX, target.itemRotationX),
    swingDamping: ease(current.swingDamping, target.swingDamping),
  };
}
