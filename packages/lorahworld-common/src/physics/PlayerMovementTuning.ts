// PlayerMovementTuning.ts
//
// The numbers and pure helpers that give player movement its feel.
// `updatePlayerPosition` is the only consumer; the client and the server
// both run it, so everything here is deterministic.
//
// The model: every step a player is pushed toward a *target speed* along the
// direction they are holding, then the world's friction bleeds a fraction of
// their horizontal velocity away (see `MovementFriction.ts`). The push is
// sized so that the two balance exactly at the target speed. Friction
// therefore decides how quickly a player gets up to speed and how quickly
// they stop — not how fast they run. That mirrors Minecraft, where walking
// on ice is the same speed as on dirt, only slower to start and stop.
//
// The speeds are sized for this game's character rather than borrowed from
// Minecraft: the rig's eyes sit 2.3 units up (FIRST_PERSON_EYE_HEIGHT on the
// client) against a Minecraft player's 1.62, so Minecraft's 4.3 blocks/s
// reads as a shuffle here. Normal movement is a jog that covers ground, and
// a sprint is a clearly faster dash on top of it.

import type { ClientControlsInput } from "@/ClientControlsInput";

/**
 * Top speed of a player moving normally (holding a direction without
 * sprinting), in world units (blocks) per second — about two and a half
 * body lengths a second, which the client animates as a jog (see
 * `getDesiredMovementAnimation`). Faster than any mob chases (see
 * `MobType`'s `move_speed`), so a player can always walk away from a fight.
 */
export const WALK_SPEED = 6.5 as const satisfies number;

/**
 * Sprinting runs this much faster than moving normally: 10.4 units/s from
 * the base speed. A big enough gap to feel like a burst the moment Shift
 * goes down, which is what the stamina it costs pays for.
 */
export const SPRINT_SPEED_MULTIPLIER = 1.6 as const satisfies number;

/**
 * A crouching player creeps at this fraction of the normal speed (about 2
 * units/s) — slow enough to feel like a deliberate sneak (Minecraft's 0.3).
 */
export const CROUCH_MOVEMENT_SPEED_MULTIPLIER = 0.3 as const satisfies number;

/**
 * Jumping while sprinting throws the player forward by this much extra
 * horizontal speed (world units per second) — about a third of the sprint
 * speed — so a sprint-jump lunges over a gap and covers more ground than a
 * sprint. Air friction sheds most of it again before the player lands.
 */
export const SPRINT_JUMP_BOOST = 4 as const satisfies number;

/** Upward speed a jump starts with (world units per second). */
export const JUMP_FORCE = 8.0 as const satisfies number;

/**
 * Gravity in world units per second squared. Together with JUMP_FORCE this
 * gives a jump of about 1.28 units high lasting about 0.64 s: enough to hop
 * up a one-block ledge, as in Minecraft.
 */
export const GRAVITY = -25.0 as const satisfies number;

/**
 * Grounded players moving slower than this with no movement input held are
 * stopped dead instead of drifting on an ever-decaying friction tail. This
 * keeps the server, client prediction, and animation state agreeing on when
 * a player has actually come to rest.
 */
export const STOP_SPEED = 0.5 as const satisfies number;

/**
 * A grounded player walking onto ground that drops away by no more than
 * this stays planted on it instead of being launched into the air. Without
 * it, a player running down any slope steeper than gravity can follow
 * leaves the ground on every step and gets the air rules (weak friction,
 * weak control) instead of the ground rules — which is how running
 * downhill used to pile up speed. Anything deeper is a real drop and the
 * player falls.
 */
export const MAX_STEP_DOWN_HEIGHT = 0.55 as const satisfies number;

/**
 * The most slippery footing the push is ever sized for, as the fraction of
 * horizontal velocity kept per fixed step (a coefficient of 1.2 per second;
 * the default air drag and Minecraft's ice both sit below it, so both keep
 * the exact target speed). On anything slipperier — down to a frictionless
 * player under a spell — the push stays at this size, so such a player
 * still accelerates (without bound, since nothing bleeds the speed away)
 * instead of standing helpless.
 */
export const MAX_CONTROL_RETENTION = 0.98 as const satisfies number;

/**
 * Whether the held input counts as sprinting: the sprint key while pushing
 * forward, not backpedalling and not crouching. Strafing while sprinting is
 * fine — like Minecraft, only letting go of forward ends the sprint.
 */
export function isSprintingInput(
  inputs: Pick<
    ClientControlsInput,
    "sprint" | "moveForward" | "moveBackward" | "crouch"
  > | null,
): boolean {
  return !!(
    inputs?.sprint &&
    inputs.moveForward &&
    !inputs.moveBackward &&
    !inputs.crouch
  );
}

/**
 * The speed the held input pushes the player toward: walking, scaled by
 * sprinting or crouching, then by the player's Speed stat (a non-finite or
 * non-positive multiplier counts as neutral rather than freezing or
 * NaN-poisoning the simulation).
 */
export function movementTargetSpeed(
  inputs: ClientControlsInput | null,
  movementSpeedMultiplier: number,
): number {
  const statMultiplier: number =
    Number.isFinite(movementSpeedMultiplier) && movementSpeedMultiplier > 0
      ? movementSpeedMultiplier
      : 1;
  let speed: number = WALK_SPEED * statMultiplier;
  if (inputs?.crouch) {
    speed *= CROUCH_MOVEMENT_SPEED_MULTIPLIER;
  } else if (isSprintingInput(inputs)) {
    speed *= SPRINT_SPEED_MULTIPLIER;
  }
  return speed;
}

export interface IMovementWishDirection {
  /** Unit direction on the ground plane the player is pushing along. */
  x: number;
  z: number;
  /** False when no movement key is held (or they cancel out). */
  moving: boolean;
}

/**
 * The direction the movement keys push along, relative to the camera's
 * horizontal heading (forward = (sin yaw, cos yaw), matching the character
 * model's yaw convention). Normalised, so holding two keys on a diagonal
 * moves no faster than one.
 */
export function movementWishDirection(
  inputs: ClientControlsInput | null,
  cameraYaw: number,
): IMovementWishDirection {
  const forwardX: number = Math.sin(cameraYaw);
  const forwardZ: number = Math.cos(cameraYaw);
  // Rightward basis vector on the ground plane (forward x up)
  const rightX: number = -forwardZ;
  const rightZ: number = forwardX;

  const forward: number =
    (inputs?.moveForward ? 1 : 0) - (inputs?.moveBackward ? 1 : 0);
  const right: number =
    (inputs?.moveRight ? 1 : 0) - (inputs?.moveLeft ? 1 : 0);
  const x: number = forwardX * forward + rightX * right;
  const z: number = forwardZ * forward + rightZ * right;
  const length: number = Math.hypot(x, z);
  if (length < 1e-9) {
    return { x: 0, z: 0, moving: false };
  }
  return { x: x / length, z: z / length, moving: true };
}

/**
 * How much speed (world units per second) one fixed step adds along the
 * wish direction so that, against footing keeping `retention` of the
 * velocity per step, the player settles at exactly `targetSpeed`:
 * `v = (v + a) * r` has the fixed point `v = a * r / (1 - r)`.
 */
export function movementAccelerationPerStep(
  targetSpeed: number,
  retention: number,
): number {
  const control: number = Math.min(retention, MAX_CONTROL_RETENTION);
  if (!(control > 0)) {
    // Footing that sheds the whole velocity every step: nothing the player
    // does can move them, so do not push at all (avoids Infinity * 0)
    return 0;
  }
  return (targetSpeed * (1 - control)) / control;
}
