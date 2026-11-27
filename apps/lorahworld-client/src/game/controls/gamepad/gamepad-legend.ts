// gamepad-legend.ts
//
// The controls legend the HUD shows a player who picks up a controller,
// built from the binding tables so it always says what the buttons do,
// in the names printed on the player's own pad. Pure.

import type { GamepadButtonName } from "./gamepad-snapshot";
import { gamepadButtonLabel, type GamepadFamily } from "./gamepad-family";
import {
  GAMEPAD_HELD_BINDINGS,
  gamepadPressBindings,
  type GamepadDialogId,
  type TGamepadCommand,
} from "./gamepad-bindings";

export interface IGamepadLegendEntry {
  /** The control's names on this pad ("RT", or "LB / RB" for a pair). */
  keys: string;
  /** What it does. */
  text: string;
}

const DIALOG_TEXT: Readonly<Record<GamepadDialogId, string>> = {
  inventory: "inventory",
  skills: "skills",
  crafting: "crafting",
  map: "map",
  emotes: "emotes",
  mapEditor: "palette",
};

/** What a command does, in a word or two; null for one the world never binds. */
export function describeGamepadCommand(command: TGamepadCommand): string | null {
  switch (command.kind) {
    case "cycle_hotbar":
      return "hotbar";
    case "switch_ability":
      return "switch ability";
    case "toggle_dialog":
      return DIALOG_TEXT[command.dialog];
    case "drop_item":
      return "drop item";
    case "toggle_camera_view":
      return "swap view";
    case "open_game_menu":
      return "game menu";
    case "map_editor_rotate":
      return "turn prefab";
    case "map_editor_cycle_tool":
      return "tool";
    case "map_editor_resize_brush":
      return "brush size";
    case "close_game_menu":
    case "close_dialogs":
    case "npc_reply_highlight":
    case "npc_reply_choose":
    case "menu_move":
    case "menu_activate":
    case "menu_back":
    case "menu_tab":
    case "menu_scroll":
      return null;
  }
}

/** The held and toggled controls, first: the ones a player needs to move and act. */
const HELD_LEGEND: ReadonlyArray<{ button: GamepadButtonName; text: string }> = [
  { button: GAMEPAD_HELD_BINDINGS.primary, text: "attack / mine" },
  { button: GAMEPAD_HELD_BINDINGS.secondary, text: "use / place / talk" },
  { button: GAMEPAD_HELD_BINDINGS.jump, text: "jump" },
  { button: GAMEPAD_HELD_BINDINGS.crouch, text: "crouch" },
  { button: GAMEPAD_HELD_BINDINGS.sprint, text: "sprint" },
];

/**
 * Every control in order — the sticks, the held buttons, then the press
 * bindings, a pair that does one thing (the bumpers' hotbar) as one entry.
 */
export function gamepadLegend(family: GamepadFamily, editsMap: boolean): IGamepadLegendEntry[] {
  const label = (button: GamepadButtonName): string => gamepadButtonLabel(family, button);
  const entries: IGamepadLegendEntry[] = [
    { keys: "Left stick", text: "walk" },
    { keys: "Right stick", text: "look" },
    ...HELD_LEGEND.map(({ button, text }) => ({ keys: label(button), text })),
  ];
  const pressEntries: Array<{ buttons: GamepadButtonName[]; text: string }> = [];
  for (const [button, command] of Object.entries(gamepadPressBindings(editsMap)) as Array<
    [GamepadButtonName, TGamepadCommand]
  >) {
    const text: string | null = describeGamepadCommand(command);
    if (text === null) {
      continue;
    }
    const same = pressEntries.find((entry) => entry.text === text);
    if (same) {
      same.buttons.push(button);
    } else {
      pressEntries.push({ buttons: [button], text });
    }
  }
  return [
    ...entries,
    ...pressEntries.map(({ buttons, text }) => ({ keys: buttons.map(label).join(" / "), text })),
  ];
}

/** The legend as one line, the way the mouse's hint reads. */
export function formatGamepadLegend(entries: readonly IGamepadLegendEntry[]): string {
  return entries.map(({ keys, text }) => `${keys} ${text}`).join(" · ");
}
