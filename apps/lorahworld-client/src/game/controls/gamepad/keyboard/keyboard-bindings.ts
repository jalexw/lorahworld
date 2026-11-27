// keyboard-bindings.ts
//
// What the pad's buttons do while the on-screen keyboard is open, as data:
// the D-pad (and the left stick) move its cursor, confirm types the key
// under it, and the face buttons and a bumper are shortcuts for the
// backspace, the space and the shift key; back or start closes it. The
// page navigator's step reads these, the keyboard's hint line names them.

import type { GamepadButtonName } from "../gamepad-snapshot";
import type { MenuDirection } from "../menu/spatial-navigation";

export type TOnScreenKeyboardCommand =
  | { readonly kind: "keyboard_move"; readonly direction: MenuDirection }
  | { readonly kind: "keyboard_press" }
  | { readonly kind: "keyboard_backspace" }
  | { readonly kind: "keyboard_space" }
  | { readonly kind: "keyboard_shift" }
  | { readonly kind: "keyboard_close" };

export const ON_SCREEN_KEYBOARD_BINDINGS: Readonly<Partial<Record<GamepadButtonName, TOnScreenKeyboardCommand>>> = {
  south: { kind: "keyboard_press" },
  west: { kind: "keyboard_backspace" },
  north: { kind: "keyboard_space" },
  leftBumper: { kind: "keyboard_shift" },
  east: { kind: "keyboard_close" },
  start: { kind: "keyboard_close" },
};

/** The keyboard's shortcuts for its hint line, in order: [button, what it does]. */
export const ON_SCREEN_KEYBOARD_HINTS: ReadonlyArray<readonly [GamepadButtonName, string]> = [
  ["south", "type"],
  ["west", "delete"],
  ["north", "space"],
  ["leftBumper", "shift"],
  ["east", "done"],
];
