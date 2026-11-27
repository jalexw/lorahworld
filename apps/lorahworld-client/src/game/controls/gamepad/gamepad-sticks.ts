// gamepad-sticks.ts
//
// The feel of the two sticks: how far the left one must be pushed before
// the character walks (along its heading, as the touch stick walks), and
// how the right one turns the view — a dead zone, then a curve so a small
// push aims finely and a full one turns fast, at a rate per second rather
// than per frame. Pure, so the feel is unit tested.

import { joystickMagnitude, type IJoystickVector } from "../virtual-joystick";

/** Pushes of the left stick shorter than this are a resting (or worn) stick. */
export const GAMEPAD_WALK_DEAD_ZONE = 0.25 as const satisfies number;

/** The right stick turns the view once pushed past this. */
export const GAMEPAD_LOOK_DEAD_ZONE = 0.15 as const satisfies number;

/**
 * Radians per second the view turns with the right stick pushed fully to
 * the side: a little over half a turn a second.
 */
export const GAMEPAD_LOOK_YAW_RADIANS_PER_SECOND = 3.4 as const satisfies number;

/** ...and tilts with it pushed fully up or down (the pitch has less to cross). */
export const GAMEPAD_LOOK_PITCH_RADIANS_PER_SECOND = 2.4 as const satisfies number;

/**
 * The look's response curve: the push past the dead zone, rescaled to
 * 0–1, is raised to this power before it sets the turning speed.
 */
export const GAMEPAD_LOOK_EXPONENT = 2 as const satisfies number;

/**
 * The stick past a radial dead zone (in [0, 1)), rescaled so the push
 * grows from 0 at the dead zone's edge to 1 at the rim — no jump in speed
 * as it leaves the dead zone; null on or inside the dead zone's edge.
 */
export function applyRadialDeadZone(
  stick: IJoystickVector,
  deadZone: number,
): IJoystickVector | null {
  const magnitude: number = joystickMagnitude(stick);
  if (magnitude <= deadZone) {
    return null;
  }
  const rescaled: number = (magnitude - deadZone) / (1 - deadZone);
  const scale: number = rescaled / Math.hypot(stick.x, stick.y);
  return { x: stick.x * scale, y: stick.y * scale };
}

/**
 * The left stick as a walk: null while it rests inside the dead zone,
 * otherwise the push itself — its heading is the walk's, and any push
 * walks at full speed (the wire input has no analog speed).
 */
export function gamepadWalkStick(stick: IJoystickVector): IJoystickVector | null {
  return joystickMagnitude(stick) >= GAMEPAD_WALK_DEAD_ZONE ? { x: stick.x, y: stick.y } : null;
}

/** How far the right stick turns the view over `deltaSeconds`, in radians. */
export interface IGamepadLookDelta {
  /** Positive turns right. */
  yaw: number;
  /** Positive looks up. */
  pitch: number;
}

export const NO_GAMEPAD_LOOK: IGamepadLookDelta = Object.freeze({ yaw: 0, pitch: 0 });

/** The right stick's turn of the view this frame: pushed right turns right, pushed up looks up. */
export function gamepadLookDelta(stick: IJoystickVector, deltaSeconds: number): IGamepadLookDelta {
  const past: IJoystickVector | null = applyRadialDeadZone(stick, GAMEPAD_LOOK_DEAD_ZONE);
  if (!past || !(deltaSeconds > 0)) {
    return NO_GAMEPAD_LOOK;
  }
  const magnitude: number = Math.hypot(past.x, past.y);
  const curved: number = Math.pow(magnitude, GAMEPAD_LOOK_EXPONENT) / magnitude;
  return {
    yaw: past.x * curved * GAMEPAD_LOOK_YAW_RADIANS_PER_SECOND * deltaSeconds,
    pitch: past.y * curved * GAMEPAD_LOOK_PITCH_RADIANS_PER_SECOND * deltaSeconds,
  };
}

/** CSS pixels per second a menu scrolls with the right stick pushed fully up or down. */
export const GAMEPAD_MENU_SCROLL_PIXELS_PER_SECOND = 900 as const satisfies number;

/**
 * How far the right stick scrolls an open menu this frame, in CSS pixels
 * (positive scrolls down, as pulling the stick toward you does): the look's
 * dead zone and curve, its vertical push only.
 */
export function gamepadMenuScroll(stick: IJoystickVector, deltaSeconds: number): number {
  const past: IJoystickVector | null = applyRadialDeadZone(stick, GAMEPAD_LOOK_DEAD_ZONE);
  if (!past || !(deltaSeconds > 0) || past.y === 0) {
    return 0;
  }
  const magnitude: number = Math.hypot(past.x, past.y);
  const curved: number = Math.pow(magnitude, GAMEPAD_LOOK_EXPONENT) / magnitude;
  return 0 - past.y * curved * GAMEPAD_MENU_SCROLL_PIXELS_PER_SECOND * deltaSeconds;
}

/** Radians per second the right stick, pushed fully to the side, turns a preview (the character editor's). */
export const GAMEPAD_PREVIEW_SPIN_RADIANS_PER_SECOND = 2.6 as const satisfies number;

/**
 * How far the right stick turns a preview this frame, in radians about
 * the up axis: pushed right, the side facing the viewer turns toward the
 * right of the screen (a positive turn, as dragging it would), with the
 * look's dead zone and curve, its sideways push only.
 */
export function gamepadPreviewSpin(stick: IJoystickVector, deltaSeconds: number): number {
  const past: IJoystickVector | null = applyRadialDeadZone(stick, GAMEPAD_LOOK_DEAD_ZONE);
  if (!past || !(deltaSeconds > 0) || past.x === 0) {
    return 0;
  }
  const magnitude: number = Math.hypot(past.x, past.y);
  const curved: number = Math.pow(magnitude, GAMEPAD_LOOK_EXPONENT) / magnitude;
  return past.x * curved * GAMEPAD_PREVIEW_SPIN_RADIANS_PER_SECOND * deltaSeconds;
}
