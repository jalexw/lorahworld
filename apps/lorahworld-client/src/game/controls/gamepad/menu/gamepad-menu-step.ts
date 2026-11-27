// gamepad-menu-step.ts
//
// The pad over a menu — the game menu or a menu dialog — pure: the D-pad
// or the left stick moves the focus (a pulse as it is pushed, repeating
// while held), the confirm button presses what is in focus, the back
// button backs out of the innermost layer (a select's open list, then the
// dialog: Esc's job), the bumpers turn the dialog's tabs, start closes it
// all, and the button that opened a dialog closes it again. A dialog with
// controls of its own (a conversation's replies) has its bindings first.

import type { GamepadButtonName } from "../gamepad-snapshot";
import type { IGamepadContext } from "../gamepad-step";
import {
  GAMEPAD_DIALOG_BINDINGS,
  GAMEPAD_DPAD_BUTTONS,
  GAMEPAD_MENU_BINDINGS,
  GAMEPAD_MENU_CLOSE_BUTTON,
  gamepadPressBindings,
  type GamepadBindings,
  type TGamepadCommand,
} from "../gamepad-bindings";
import type { MenuDirection } from "./spatial-navigation";

const DPAD: ReadonlySet<GamepadButtonName> = new Set(Object.values(GAMEPAD_DPAD_BUTTONS));

/** The commands a menu frame sends: the direction's pulse first, then the presses in button order. */
export function gamepadMenuCommands(
  pressed: readonly GamepadButtonName[],
  pulse: MenuDirection | null,
  context: Pick<IGamepadContext, "gameMenuOpen" | "openDialog" | "editsMap">,
): TGamepadCommand[] {
  if (pressed.includes(GAMEPAD_MENU_CLOSE_BUTTON)) {
    return [context.gameMenuOpen ? { kind: "close_game_menu" } : { kind: "close_dialogs" }];
  }
  const openDialog = context.gameMenuOpen ? null : context.openDialog;
  const own: GamepadBindings = openDialog ? (GAMEPAD_DIALOG_BINDINGS[openDialog] ?? {}) : {};
  const openers: GamepadBindings = gamepadPressBindings(context.editsMap);
  const commands: TGamepadCommand[] = [];
  if (pulse) {
    commands.push(own[GAMEPAD_DPAD_BUTTONS[pulse]] ?? { kind: "menu_move", direction: pulse });
  }
  for (const button of pressed) {
    if (DPAD.has(button)) {
      continue; // the pulses' business
    }
    const command: TGamepadCommand | undefined = own[button] ?? GAMEPAD_MENU_BINDINGS[button];
    if (command) {
      commands.push(command);
      continue;
    }
    const opener: TGamepadCommand | undefined = openers[button];
    if (opener?.kind === "toggle_dialog" && opener.dialog === openDialog) {
      commands.push(opener);
    }
  }
  return commands;
}
