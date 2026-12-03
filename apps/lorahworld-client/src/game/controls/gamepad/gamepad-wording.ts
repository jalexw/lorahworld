// gamepad-wording.ts
//
// Text that names a gamepad's buttons by what they do — `{jump}`, `{use}`,
// `{inventory}` — with each token put in as the button bound to it, in the
// names printed on the player's own pad: "Press {use} to talk" reads
// "Press LT to talk" on an Xbox pad and "Press L2 to talk" on a DualSense.
// The tutorial's controller wording (`@lorahworld/common/Tutorial`) and the
// HUD's own hints use it, so a rebinding rewords them all. Pure.

import type { TutorialGamepadToken } from "@lorahworld/common/Tutorial";
import type { GamepadButtonName } from "./gamepad-snapshot";
import { gamepadButtonLabel, type GamepadFamily } from "./gamepad-family";
import {
  GAMEPAD_HELD_BINDINGS,
  GAMEPAD_MENU_BINDINGS,
  GAMEPAD_MENU_CLOSE_BUTTON,
  GAMEPAD_WORLD_BINDINGS,
  type GamepadBindings,
  type TGamepadCommand,
} from "./gamepad-bindings";

/** The buttons `bindings` bind to commands `matches` picks, in button order. */
function buttonsFor(
  bindings: GamepadBindings,
  matches: (command: TGamepadCommand) => boolean,
): GamepadButtonName[] {
  return (Object.entries(bindings) as Array<[GamepadButtonName, TGamepadCommand]>)
    .filter(([, command]) => matches(command))
    .map(([button]) => button);
}

function worldButtonsFor(matches: (command: TGamepadCommand) => boolean): GamepadButtonName[] {
  return buttonsFor(GAMEPAD_WORLD_BINDINGS, matches);
}

/** Each token's buttons: the tutorial's (checked against its list) and the HUD's. */
export const GAMEPAD_WORDING_TOKENS = {
  jump: [GAMEPAD_HELD_BINDINGS.jump],
  crouch: [GAMEPAD_HELD_BINDINGS.crouch],
  sprint: [GAMEPAD_HELD_BINDINGS.sprint],
  attack: [GAMEPAD_HELD_BINDINGS.primary],
  use: [GAMEPAD_HELD_BINDINGS.secondary],
  confirm: buttonsFor(GAMEPAD_MENU_BINDINGS, (command) => command.kind === "menu_activate"),
  back: buttonsFor(GAMEPAD_MENU_BINDINGS, (command) => command.kind === "menu_back"),
  tabs: buttonsFor(GAMEPAD_MENU_BINDINGS, (command) => command.kind === "menu_tab"),
  close: [GAMEPAD_MENU_CLOSE_BUTTON],
  inventory: worldButtonsFor((command) => command.kind === "toggle_dialog" && command.dialog === "inventory"),
  map: worldButtonsFor((command) => command.kind === "toggle_dialog" && command.dialog === "map"),
  hotbar: worldButtonsFor((command) => command.kind === "cycle_hotbar"),
  menu: worldButtonsFor((command) => command.kind === "open_game_menu"),
} as const satisfies Record<
  TutorialGamepadToken | "back" | "tabs" | "close" | "map" | "menu",
  readonly GamepadButtonName[]
>;

export type GamepadWordingToken = keyof typeof GAMEPAD_WORDING_TOKENS;

function isWordingToken(token: string): token is GamepadWordingToken {
  return Object.prototype.hasOwnProperty.call(GAMEPAD_WORDING_TOKENS, token);
}

/** `text` with each known `{token}` put in as its buttons' names on a `family` pad (a pair as "LB / RB"). */
export function resolveGamepadWording(text: string, family: GamepadFamily): string {
  return text.replace(/\{(\w+)\}/g, (whole: string, token: string): string =>
    isWordingToken(token)
      ? GAMEPAD_WORDING_TOKENS[token].map((button) => gamepadButtonLabel(family, button)).join(" / ")
      : whole,
  );
}

const USE_HAND_PROMPT = /^(Right click|Tap Use)\b/;

/**
 * A prompt for the use hand — "Right click to open", "Tap Use to talk",
 * "Right click: Sow" — reworded for a pad's use button ("LT to open").
 * Anything else is left as it is.
 */
export function gamepadUsePrompt(action: string, family: GamepadFamily): string {
  return action.replace(USE_HAND_PROMPT, resolveGamepadWording("{use}", family));
}
