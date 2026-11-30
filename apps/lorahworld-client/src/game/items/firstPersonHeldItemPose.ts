import type { Handedness } from "@/lib/Handedness";
import { BOW_FORWARD_TILT_RADIANS } from "./HeldItemGrip";
import {
  getFirstPersonStrikeArcOffset,
  type FirstPersonStrikeArcKind,
} from "./firstPersonStrikeArcs";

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
 * - `loose`: a bow kicks with the shot (the string and arrow are the bow
 *   model's; the hand is already up in the aim).
 * - the sword's and the battleaxe's strikes, each its own arc (see
 *   `firstPersonStrikeArcs`): `slash`, `thrust`, `chop`, `spin`, `cleave`,
 *   `sweep`, `slam`.
 */
export type FirstPersonActionKind =
  | "swing"
  | "cast"
  | "loose"
  | FirstPersonStrikeArcKind;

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

export interface FirstPersonPoseBow {
  /**
   * How far the bow is up in the aim, 0 to 1 (see `getBowAimWeight`): the
   * hand comes in from the corner to hold it upright under the crosshair.
   */
  aim: number;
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
  /** A held bow's aim, or null when no bow is up. */
  bow?: FirstPersonPoseBow | null;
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
    case "fishing_cast":
      return "cast";
    case "bow_release":
    case "fishing_reel":
      return "loose";
    case "sword_slash":
      return "slash";
    case "sword_thrust":
      return "thrust";
    case "sword_crushing_blow":
    case "axe_sunder":
      return "chop";
    case "sword_whirlwind":
      return "spin";
    case "axe_cleave":
      return "cleave";
    case "axe_reaping_sweep":
      return "sweep";
    case "axe_earthshaker":
      return "slam";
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

// Bow aim: the hand comes in from the corner and holds the bow upright at
// arm's length below and beside the crosshair, canted a touch. The pitch
// takes back the forward lean the bow is carried with
// (`BOW_FORWARD_TILT_RADIANS`), so the arrow on the string lies parallel to
// the line of sight and reads as pointing at the crosshair, its drawn end
// (and the fist on the string) down in the near corner of the view.
const BOW_AIM_POSITION: readonly [number, number, number] = [0.2, -0.16, -1.05];
const BOW_AIM_ROTATION: readonly [number, number, number] = [
  BOW_FORWARD_TILT_RADIANS,
  0,
  -0.14,
];
/** How much of the walk bob survives while aiming (a steadier hold). */
const BOW_AIM_BOB_SCALE = 0.35;

// Loose: the bow hand kicks forward and dips as the string snaps home.
const LOOSE_KICK_FORWARD = 0.05;
const LOOSE_KICK_DROP = 0.025;
const LOOSE_KICK_RADIANS = 0.12;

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

/** Smooth 0→1 ease (zero slope at both ends). */
function smoothstep(value: number): number {
  const t: number = clamp01(value);
  return t * t * (3 - 2 * t);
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

  // A bow up in the aim draws the hand in from the corner
  const aim: number = smoothstep(opts.bow?.aim ?? 0);
  if (aim > 0) {
    // Mirrored like the rest pose: screen-x and the yaw/roll flip
    const aimPosition: readonly number[] = [
      BOW_AIM_POSITION[0] * m,
      BOW_AIM_POSITION[1],
      BOW_AIM_POSITION[2],
    ];
    const aimRotation: readonly number[] = [
      BOW_AIM_ROTATION[0],
      BOW_AIM_ROTATION[1] * m,
      BOW_AIM_ROTATION[2] * m,
    ];
    for (let axis = 0; axis < 3; axis++) {
      position[axis] = position[axis]! + (aimPosition[axis]! - position[axis]!) * aim;
      rotation[axis] = rotation[axis]! + (aimRotation[axis]! - rotation[axis]!) * aim;
    }
  }

  const action = opts.action ?? null;
  if (action) {
    // Out-and-back arc: zero at both ends, peaking mid-action
    const arc: number = Math.sin(clamp01(action.progress) * Math.PI);
    if (action.kind === "loose") {
      position[1] -= LOOSE_KICK_DROP * arc;
      position[2] -= LOOSE_KICK_FORWARD * arc;
      rotation[0] -= LOOSE_KICK_RADIANS * arc;
    } else if (action.kind === "swing") {
      position[0] -= SWING_ACROSS * arc * m;
      position[1] -= SWING_DROP * arc;
      position[2] -= SWING_FORWARD * arc;
      rotation[0] -= SWING_CHOP_RADIANS * arc;
      rotation[1] += SWING_SWEEP_RADIANS * arc * m;
    } else if (action.kind !== "cast") {
      // A strike's own arc, keyframed (it starts and ends at rest too)
      const offset = getFirstPersonStrikeArcOffset(
        action.kind,
        action.progress,
        m === -1 ? -1 : 1,
      );
      for (let axis = 0; axis < 3; axis++) {
        position[axis] = position[axis]! + offset.position[axis]!;
        rotation[axis] = rotation[axis]! + offset.rotation[axis]!;
      }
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
    const intensity: number =
      clamp01(bob.intensity) * (1 - (1 - BOW_AIM_BOB_SCALE) * aim);
    position[1] +=
      Math.sin(bob.phase * 2) *
      (BOB_BASE_AMPLITUDE_Y + BOB_MOVE_AMPLITUDE_Y * intensity);
    position[0] +=
      Math.cos(bob.phase) *
      (BOB_BASE_AMPLITUDE_X + BOB_MOVE_AMPLITUDE_X * intensity);
  }

  return { position, rotation };
}
