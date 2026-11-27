// gamepad-bindings.ts
//
// What each button does, as data: the command a press sends in the world
// (a map editor trading a few for its tools) and over a menu (a dialog
// with controls of its own first), and the buttons held or toggled for
// movement and the two hands.
// The pure step (gamepad-step.ts) and the HUD's legend (gamepad-legend.ts)
// read these tables; gamepad-commands.ts carries the commands out through
// the code the keys and the touch menu row run.

import type { MenuDialogId } from "@/stores/menu-dialogs";
import type { GamepadButtonName } from "./gamepad-snapshot";
import type { MenuDirection } from "./menu/spatial-navigation";

/** A menu dialog a button opens, and closes again. */
export type GamepadDialogId = "inventory" | "skills" | "crafting" | "map" | "emotes" | "mapEditor";

export type TGamepadCommand =
  | { readonly kind: "cycle_hotbar"; readonly direction: 1 | -1 }
  | { readonly kind: "switch_ability" }
  | { readonly kind: "toggle_dialog"; readonly dialog: GamepadDialogId }
  | { readonly kind: "drop_item" }
  | { readonly kind: "toggle_camera_view" }
  | { readonly kind: "open_game_menu" }
  | { readonly kind: "close_game_menu" }
  | { readonly kind: "close_dialogs" }
  | { readonly kind: "map_editor_rotate" }
  | { readonly kind: "map_editor_cycle_tool"; readonly direction: 1 | -1 }
  | { readonly kind: "map_editor_resize_brush"; readonly by: 1 | -1 }
  | { readonly kind: "npc_reply_highlight"; readonly direction: 1 | -1 }
  | { readonly kind: "npc_reply_choose" }
  | { readonly kind: "menu_move"; readonly direction: MenuDirection }
  | { readonly kind: "menu_activate" }
  | { readonly kind: "menu_back" }
  | { readonly kind: "menu_tab"; readonly direction: 1 | -1 }
  | { readonly kind: "menu_scroll"; readonly pixels: number };

export type TGamepadCommandKind = TGamepadCommand["kind"];

export type GamepadBindings = Readonly<Partial<Record<GamepadButtonName, TGamepadCommand>>>;

/** What a press does in the world, keys' equivalents in brackets. */
export const GAMEPAD_WORLD_BINDINGS: GamepadBindings = {
  // The hotbar's neighbours (the digits)
  leftBumper: { kind: "cycle_hotbar", direction: -1 },
  rightBumper: { kind: "cycle_hotbar", direction: 1 },
  // The held weapon's next ability (R)
  west: { kind: "switch_ability" },
  // The inventory (I)
  north: { kind: "toggle_dialog", dialog: "inventory" },
  // Crafting (B), the skills (K), the emotes (G)
  dpadLeft: { kind: "toggle_dialog", dialog: "crafting" },
  dpadRight: { kind: "toggle_dialog", dialog: "skills" },
  dpadUp: { kind: "toggle_dialog", dialog: "emotes" },
  // Throw one of the held item (Q)
  dpadDown: { kind: "drop_item" },
  // The world map (M)
  back: { kind: "toggle_dialog", dialog: "map" },
  // First / third person (V)
  rightStick: { kind: "toggle_camera_view" },
  // The game menu (Esc)
  start: { kind: "open_game_menu" },
};

/**
 * A map editor's: the palette for the inventory (P), the tools on the
 * bumpers (1–3), the prefab's turn for the ability (R) and the brush's
 * size on the D-pad (the bracket keys).
 */
export const GAMEPAD_MAP_EDITOR_BINDINGS: GamepadBindings = {
  ...GAMEPAD_WORLD_BINDINGS,
  leftBumper: { kind: "map_editor_cycle_tool", direction: -1 },
  rightBumper: { kind: "map_editor_cycle_tool", direction: 1 },
  west: { kind: "map_editor_rotate" },
  north: { kind: "toggle_dialog", dialog: "mapEditor" },
  dpadUp: { kind: "map_editor_resize_brush", by: 1 },
  dpadDown: { kind: "map_editor_resize_brush", by: -1 },
};

/** The press bindings for the player's game mode. */
export function gamepadPressBindings(editsMap: boolean): GamepadBindings {
  return editsMap ? GAMEPAD_MAP_EDITOR_BINDINGS : GAMEPAD_WORLD_BINDINGS;
}

/**
 * What a press does over a menu dialog with controls of its own, besides
 * the back buttons and the button that opened it: a conversation's
 * replies, highlighted with the D-pad and picked with the confirm button
 * (the number keys).
 */
export const GAMEPAD_DIALOG_BINDINGS: Readonly<Partial<Record<MenuDialogId, GamepadBindings>>> = {
  npcDialog: {
    dpadUp: { kind: "npc_reply_highlight", direction: -1 },
    dpadLeft: { kind: "npc_reply_highlight", direction: -1 },
    dpadDown: { kind: "npc_reply_highlight", direction: 1 },
    dpadRight: { kind: "npc_reply_highlight", direction: 1 },
    south: { kind: "npc_reply_choose" },
  },
};

/**
 * What a press does over any menu — the game menu or a dialog — besides
 * the D-pad (and the left stick) moving the focus: confirm presses what is
 * in focus, back backs out of the innermost layer (Esc), the bumpers turn
 * the tabs.
 */
export const GAMEPAD_MENU_BINDINGS: GamepadBindings = {
  south: { kind: "menu_activate" },
  east: { kind: "menu_back" },
  leftBumper: { kind: "menu_tab", direction: -1 },
  rightBumper: { kind: "menu_tab", direction: 1 },
};

/** Pressed over any menu, closes it all at once. */
export const GAMEPAD_MENU_CLOSE_BUTTON = "start" as const satisfies GamepadButtonName;

/** The D-pad's buttons by the direction each points. */
export const GAMEPAD_DPAD_BUTTONS = {
  up: "dpadUp",
  down: "dpadDown",
  left: "dpadLeft",
  right: "dpadRight",
} as const satisfies Record<MenuDirection, GamepadButtonName>;

/** The buttons read every frame rather than on a press: movement and the two hands. */
export const GAMEPAD_HELD_BINDINGS = {
  /** Held: jump — and, flying, rise (Space). */
  jump: "south",
  /** Pressed: crouch, or stand back up — a toggle, like the touch Crouch (Ctrl). */
  crouch: "east",
  /** Pressed with the stick pushed: sprint until the stick stops pushing forward (Shift). */
  sprint: "leftStick",
  /** Pulled: the attack hand, for as long as it is held (left click). */
  primary: "rightTrigger",
  /** Pulled: the use hand (right click). */
  secondary: "leftTrigger",
} as const satisfies Record<string, GamepadButtonName>;
