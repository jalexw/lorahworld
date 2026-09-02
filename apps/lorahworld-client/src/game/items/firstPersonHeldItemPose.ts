import type { Handedness } from "@/lib/Handedness";

/**
 * Pose math for the first-person held item "view model" — the equipped
 * item + hand rendered as a child of the camera while the first-person view
 * is active. Everything here is expressed in camera-local space (the camera
 * looks down -Z, +Y is up, +X is screen-right), so applying a pose to the
 * view model group is a straight position/rotation set.
 *
 * Kept free of three.js and React so the mirroring and animation curves can
 * be unit tested: `FirstPersonHeldItem` reads the combat store each frame
 * and applies whatever this returns.
 */

export interface FirstPersonHeldItemPose {
  /** Camera-local position of the hand group. */
  position: [number, number, number];
  /** Camera-local XYZ euler rotation of the hand group, in radians. */
  rotation: [number, number, number];
}

/**
 * The one-shot action the view model is currently animating, mapped from the
 * character animation clip the combat store recorded:
 * - `swing`: a chop down and across — melee attacks and block place/break.
 * - `cast`: the item is pushed forward and leveled at the target.
 */
export type FirstPersonActionKind = "swing" | "cast";

export interface FirstPersonPoseAction {
  kind: FirstPersonActionKind;
  /** 0 at trigger time, 1 once the action has fully played out. */
  progress: number;
}

export interface FirstPersonPoseBob {
  /**
   * Accumulated walk-bob phase in radians. The caller advances it faster the
   * faster the player moves, so the sway frequency follows their gait.
   */
  phase: number;
  /** 0 standing still to 1 at full sprint; scales the sway amplitude. */
  intensity: number;
}

export interface FirstPersonPoseEquip {
  /**
   * Overall progress of the held item swap (see `heldItemSwap`): 0 as the
   * old item starts into the pocket, 0.5 at the handoff, 1 once the new item
   * is back in hand.
   */
  progress: number;
}

export interface FirstPersonHeldItemPoseOpts {
  handedness: Handedness;
  /** The in-flight one-shot action, or null when resting. */
  action?: FirstPersonPoseAction | null;
  /**
   * The in-flight item swap, or null when none: the hand dips toward the
   * pocket at the bottom of the screen while the item itself shrinks away.
   */
  equip?: FirstPersonPoseEquip | null;
  /** View sway; omit for a perfectly still pose (e.g. tests). */
  bob?: FirstPersonPoseBob | null;
}

/**
 * Map a combat store clip id onto the view model animation it drives, or
 * null for clip ids the view model has no animation for.
 */
export function getFirstPersonActionKind(
  clipId: string,
): FirstPersonActionKind | null {
  switch (clipId) {
    case "attacking":
      return "swing";
    case "casting":
      return "cast";
    default:
      return null;
  }
}

/**
 * Rest pose for the right hand: low in the bottom-right corner of the view,
 * far enough forward not to clip the near plane, angled slightly in toward
 * the crosshair. The left hand is this mirrored across the screen's vertical
 * centerline: position.x flips, and so do the yaw/roll rotations (pitch is
 * symmetric).
 */
const REST_POSITION: readonly [number, number, number] = [0.42, -0.42, -0.72];
const REST_ROTATION: readonly [number, number, number] = [-0.1, 0.2, 0.1];

// Swing: a quick chop — the hand drives forward/down and sweeps across the
// body, then recovers. sin(progress·π) shapes the whole arc so the pose
// starts and ends exactly at rest (no crossfade needed).
const SWING_CHOP_RADIANS = 1.15;
const SWING_SWEEP_RADIANS = 0.35;
const SWING_FORWARD = 0.2;
const SWING_DROP = 0.1;
const SWING_ACROSS = 0.06;

// Cast: the item is pushed out toward the crosshair and leveled at the
// target, rising slightly, then drawn back.
const CAST_PUSH_FORWARD = 0.28;
const CAST_RISE = 0.05;
const CAST_ACROSS = 0.1;
const CAST_LEVEL_RADIANS = 0.45;

// Equip: the hand drops toward the pocket at the bottom of the screen and
// tips back as it goes, bottoming out at the swap's handoff — where the item
// is scaled to nothing and the model switches — then rises with the new item.
// Deep enough to carry the fist out of the frame at the rest depth.
const EQUIP_DIP = 0.3;
const EQUIP_TIP_BACK_RADIANS = 0.35;

// Sway: a light breathing drift while standing, growing into a walk bob.
// Vertical sway runs at double the phase rate (each footfall bobs the view),
// matching how a real gait reads.
const BOB_BASE_AMPLITUDE_Y = 0.004;
const BOB_MOVE_AMPLITUDE_Y = 0.014;
const BOB_BASE_AMPLITUDE_X = 0.003;
const BOB_MOVE_AMPLITUDE_X = 0.01;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * Where the first-person hand group sits this frame. `action` and `bob`
 * offsets are added onto the handedness-mirrored rest pose; an action at
 * progress 0 or 1 contributes nothing, so the animation departs from and
 * returns to rest smoothly.
 */
export function getFirstPersonHeldItemPose(
  opts: FirstPersonHeldItemPoseOpts,
): FirstPersonHeldItemPose {
  // Mirror factor: the left hand flips screen-x and the yaw/roll rotations
  const m: number = opts.handedness === "left" ? -1 : 1;

  const position: [number, number, number] = [
    REST_POSITION[0] * m,
    REST_POSITION[1],
    REST_POSITION[2],
  ];
  const rotation: [number, number, number] = [
    REST_ROTATION[0],
    REST_ROTATION[1] * m,
    REST_ROTATION[2] * m,
  ];

  const action = opts.action ?? null;
  if (action) {
    // Out-and-back arc: zero at both ends, peaking mid-action
    const arc: number = Math.sin(clamp01(action.progress) * Math.PI);
    if (action.kind === "swing") {
      position[0] -= SWING_ACROSS * arc * m;
      position[1] -= SWING_DROP * arc;
      position[2] -= SWING_FORWARD * arc;
      rotation[0] -= SWING_CHOP_RADIANS * arc;
      rotation[1] += SWING_SWEEP_RADIANS * arc * m;
    } else {
      position[0] -= CAST_ACROSS * arc * m;
      position[1] += CAST_RISE * arc;
      position[2] -= CAST_PUSH_FORWARD * arc;
      rotation[0] -= CAST_LEVEL_RADIANS * arc;
    }
  }

  const equip = opts.equip ?? null;
  if (equip) {
    // Down-and-back-up dip: zero at both ends, deepest at the handoff
    const dip: number = Math.sin(clamp01(equip.progress) * Math.PI);
    position[1] -= EQUIP_DIP * dip;
    rotation[0] += EQUIP_TIP_BACK_RADIANS * dip;
  }

  const bob = opts.bob ?? null;
  if (bob) {
    const intensity: number = clamp01(bob.intensity);
    position[1] +=
      Math.sin(bob.phase * 2) *
      (BOB_BASE_AMPLITUDE_Y + BOB_MOVE_AMPLITUDE_Y * intensity);
    position[0] +=
      Math.cos(bob.phase) *
      (BOB_BASE_AMPLITUDE_X + BOB_MOVE_AMPLITUDE_X * intensity);
  }

  return { position, rotation };
}
