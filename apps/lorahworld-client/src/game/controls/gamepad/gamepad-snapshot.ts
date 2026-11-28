// gamepad-snapshot.ts
//
// A gamepad as the game reads it: the W3C "standard" mapping's buttons
// named by position (the face buttons by compass point, since an Xbox
// pad's A sits where a DualSense's Cross and a Nintendo pad's B do), its
// sticks in the virtual joystick's convention (x right, y up the stick =
// forward) and how far its triggers are pulled. Pure: the Gamepad API's
// object in, a plain value out, so everything downstream is tested
// without a browser.

import type { IJoystickVector } from "../virtual-joystick";

/** The standard mapping's buttons in its index order: `buttons[i]` is `GAMEPAD_BUTTONS[i]`. */
export const GAMEPAD_BUTTONS = [
  "south", // A / Cross / B on a Nintendo pad
  "east", // B / Circle / A
  "west", // X / Square / Y
  "north", // Y / Triangle / X
  "leftBumper", // LB / L1 / L
  "rightBumper", // RB / R1 / R
  "leftTrigger", // LT / L2 / ZL
  "rightTrigger", // RT / R2 / ZR
  "back", // View / Create / −
  "start", // Menu / Options / +
  "leftStick", // the left stick pressed in
  "rightStick", // the right stick pressed in
  "dpadUp",
  "dpadDown",
  "dpadLeft",
  "dpadRight",
  "home", // Xbox / PS / Home: usually kept by the system
] as const satisfies readonly string[];

export type GamepadButtonName = (typeof GAMEPAD_BUTTONS)[number];

/** The part of the Gamepad API's `Gamepad` the game reads (a test passes a plain object). */
export interface IGamepadLike {
  readonly id: string;
  readonly index: number;
  readonly connected: boolean;
  readonly mapping: string;
  readonly axes: ReadonlyArray<number>;
  readonly buttons: ReadonlyArray<{ readonly pressed: boolean; readonly value: number }>;
}

export interface IGamepadSnapshot {
  /** The left stick as pushed (no dead zone), never longer than 1. */
  leftStick: IJoystickVector;
  /** The right stick, likewise. */
  rightStick: IJoystickVector;
  /** How far each trigger is pulled, 0 to 1. */
  leftTrigger: number;
  rightTrigger: number;
  /** The buttons held down (the triggers too, once the browser calls them pressed). */
  held: ReadonlySet<GamepadButtonName>;
}

export const IDLE_GAMEPAD_SNAPSHOT: IGamepadSnapshot = Object.freeze({
  leftStick: Object.freeze({ x: 0, y: 0 }),
  rightStick: Object.freeze({ x: 0, y: 0 }),
  leftTrigger: 0,
  rightTrigger: 0,
  held: new Set<GamepadButtonName>(),
});

/**
 * Whether the pad reports the standard mapping — the only layout whose
 * button and axis indices mean the buttons above. Another layout's axis 2
 * can be a trigger resting at -1, which read as the right stick would spin
 * the view forever, so such pads are left alone.
 */
export function hasStandardMapping(pad: IGamepadLike): boolean {
  return pad.connected && pad.mapping === "standard";
}

function finiteOrZero(value: number | undefined): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/**
 * A stick's two axes as a joystick vector: the API's y grows toward the
 * player (down), the joystick's grows forward, and a square-gated stick
 * pushed into a corner is drawn back onto the unit circle.
 */
export function stickVector(axisX: number | undefined, axisY: number | undefined): IJoystickVector {
  const x: number = finiteOrZero(axisX);
  // `0 - y`, not `-y`: a resting stick is +0, never -0
  const y: number = 0 - finiteOrZero(axisY);
  const length: number = Math.hypot(x, y);
  if (length <= 1) {
    return { x, y };
  }
  return { x: x / length, y: y / length };
}

function triggerTravel(button: { readonly value: number } | undefined): number {
  return Math.min(1, Math.max(0, finiteOrZero(button?.value)));
}

/** What a standard-mapped pad holds right now. */
export function readGamepadSnapshot(pad: IGamepadLike): IGamepadSnapshot {
  const held = new Set<GamepadButtonName>();
  GAMEPAD_BUTTONS.forEach((name: GamepadButtonName, index: number): void => {
    if (pad.buttons[index]?.pressed) {
      held.add(name);
    }
  });
  return {
    leftStick: stickVector(pad.axes[0], pad.axes[1]),
    rightStick: stickVector(pad.axes[2], pad.axes[3]),
    leftTrigger: triggerTravel(pad.buttons[6]),
    rightTrigger: triggerTravel(pad.buttons[7]),
    held,
  };
}

/** The buttons held now that were not held before: this frame's presses, in button order. */
export function pressedButtons(
  before: ReadonlySet<GamepadButtonName>,
  now: ReadonlySet<GamepadButtonName>,
): GamepadButtonName[] {
  return GAMEPAD_BUTTONS.filter((name) => now.has(name) && !before.has(name));
}
