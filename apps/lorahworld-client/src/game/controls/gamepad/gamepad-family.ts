// gamepad-family.ts
//
// Whose buttons a pad has, so the prompts name what is printed on them:
// the same position is A on an Xbox pad, Cross on a DualSense and B on a
// Nintendo pad. Told from the Gamepad API's id, which carries the USB
// vendor (Chromium: "... Vendor: 054c Product: 0ce6", Firefox: "054c-0ce6-
// ...") or the product's name (Safari). Pure, so the tables are tested.

import type { GamepadButtonName } from "./gamepad-snapshot";

export const GAMEPAD_FAMILIES = ["xbox", "playstation", "nintendo"] as const satisfies readonly string[];

export type GamepadFamily = (typeof GAMEPAD_FAMILIES)[number];

const PLAYSTATION_ID = /054c|dualsense|dualshock|playstation/i;
const NINTENDO_ID = /057e|nintendo|joy-con|pro controller/i;

/**
 * The family a pad's id names. Anything not Sony's or Nintendo's gets the
 * Xbox names: the XInput layout is the one other pads copy (and what Steam
 * Input presents a remapped controller as).
 */
export function gamepadFamilyFromId(id: string): GamepadFamily {
  if (PLAYSTATION_ID.test(id)) {
    return "playstation";
  }
  if (NINTENDO_ID.test(id)) {
    return "nintendo";
  }
  return "xbox";
}

type ButtonLabels = Readonly<Record<GamepadButtonName, string>>;

const DPAD_LABELS = {
  dpadUp: "D-pad ↑",
  dpadDown: "D-pad ↓",
  dpadLeft: "D-pad ←",
  dpadRight: "D-pad →",
} as const satisfies Partial<ButtonLabels>;

/** What each family prints on each button. */
export const GAMEPAD_BUTTON_LABELS: Readonly<Record<GamepadFamily, ButtonLabels>> = {
  xbox: {
    south: "A",
    east: "B",
    west: "X",
    north: "Y",
    leftBumper: "LB",
    rightBumper: "RB",
    leftTrigger: "LT",
    rightTrigger: "RT",
    back: "View",
    start: "Menu",
    leftStick: "LS",
    rightStick: "RS",
    ...DPAD_LABELS,
    home: "Xbox",
  },
  playstation: {
    south: "Cross",
    east: "Circle",
    west: "Square",
    north: "Triangle",
    leftBumper: "L1",
    rightBumper: "R1",
    leftTrigger: "L2",
    rightTrigger: "R2",
    back: "Create",
    start: "Options",
    leftStick: "L3",
    rightStick: "R3",
    ...DPAD_LABELS,
    home: "PS",
  },
  nintendo: {
    south: "B",
    east: "A",
    west: "Y",
    north: "X",
    leftBumper: "L",
    rightBumper: "R",
    leftTrigger: "ZL",
    rightTrigger: "ZR",
    back: "−",
    start: "+",
    leftStick: "LS",
    rightStick: "RS",
    ...DPAD_LABELS,
    home: "Home",
  },
};

/** The name printed on `button` of a `family` pad. */
export function gamepadButtonLabel(family: GamepadFamily, button: GamepadButtonName): string {
  return GAMEPAD_BUTTON_LABELS[family][button];
}
