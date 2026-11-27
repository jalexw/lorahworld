// menu-direction.ts
//
// The direction a pad points in a menu — the D-pad, or the left stick
// pushed well over to one side — and the pulses it sends: one as it is
// pushed, then, held, a steady repeat after a pause, the way a key
// repeats. A direction already held when the menu opened (the D-pad press
// that opened crafting, the stick still walking) sends nothing until it is
// let go and pushed again. Pure.

import type { IGamepadSnapshot } from "../gamepad-snapshot";
import type { MenuDirection } from "./spatial-navigation";

/** The left stick points a menu direction once pushed this far toward it. */
export const MENU_STICK_THRESHOLD = 0.5 as const satisfies number;

/** Held, a direction repeats after this long... */
export const MENU_REPEAT_DELAY_SECONDS = 0.4 as const satisfies number;

/** ...and then this often. */
export const MENU_REPEAT_INTERVAL_SECONDS = 0.11 as const satisfies number;

/** The direction the pad points: the D-pad first, else the left stick's stronger axis. */
export function heldMenuDirection(snapshot: IGamepadSnapshot): MenuDirection | null {
  const { held, leftStick } = snapshot;
  if (held.has("dpadUp")) {
    return "up";
  }
  if (held.has("dpadDown")) {
    return "down";
  }
  if (held.has("dpadLeft")) {
    return "left";
  }
  if (held.has("dpadRight")) {
    return "right";
  }
  if (Math.hypot(leftStick.x, leftStick.y) < MENU_STICK_THRESHOLD) {
    return null;
  }
  if (Math.abs(leftStick.x) > Math.abs(leftStick.y)) {
    return leftStick.x > 0 ? "right" : "left";
  }
  return leftStick.y > 0 ? "up" : "down";
}

export interface IMenuRepeatState {
  /** The direction held last frame. */
  direction: MenuDirection | null;
  /** Seconds until it repeats; Infinity for one held since before the menu (it never repeats). */
  repeatIn: number;
}

export const IDLE_MENU_REPEAT: IMenuRepeatState = Object.freeze({ direction: null, repeatIn: 0 });

export interface IMenuRepeatStep {
  state: IMenuRepeatState;
  /** The move this frame, if any. */
  pulse: MenuDirection | null;
}

/**
 * This frame's pulse for the direction held, `inMenu` whether a menu is up
 * to take it (outside one the direction is only remembered).
 */
export function stepMenuRepeat(
  previous: IMenuRepeatState,
  direction: MenuDirection | null,
  inMenu: boolean,
  deltaSeconds: number,
): IMenuRepeatStep {
  if (direction === null) {
    return { state: IDLE_MENU_REPEAT, pulse: null };
  }
  if (!inMenu) {
    return { state: { direction, repeatIn: Number.POSITIVE_INFINITY }, pulse: null };
  }
  if (direction !== previous.direction) {
    return { state: { direction, repeatIn: MENU_REPEAT_DELAY_SECONDS }, pulse: direction };
  }
  const repeatIn: number = previous.repeatIn - Math.max(0, deltaSeconds);
  if (repeatIn > 0) {
    return { state: { direction, repeatIn }, pulse: null };
  }
  return {
    state: { direction, repeatIn: Math.max(repeatIn + MENU_REPEAT_INTERVAL_SECONDS, 0.01) },
    pulse: direction,
  };
}
