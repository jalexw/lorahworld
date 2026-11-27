// page-gamepad-step.ts
//
// One frame of the pad on the pages outside the game (the title screen,
// the lobby, the character editor), pure: the D-pad or the left stick moves
// the focus (a pulse as it is pushed, repeating while held), confirm
// presses what is in focus, back backs out of the innermost layer, the
// bumpers turn the tabs, the right stick scrolls (up and down) and turns a
// preview (side to side). While the on-screen keyboard is open the same
// pulses move its cursor and the buttons are its keys
// (`keyboard/keyboard-bindings.ts`).

import { pressedButtons, type GamepadButtonName, type IGamepadSnapshot } from "../gamepad-snapshot";
import { GAMEPAD_DPAD_BUTTONS, GAMEPAD_MENU_BINDINGS, type TGamepadCommand } from "../gamepad-bindings";
import { gamepadMenuScroll, gamepadPreviewSpin } from "../gamepad-sticks";
import {
  IDLE_MENU_REPEAT,
  heldMenuDirection,
  stepMenuRepeat,
  type IMenuRepeatState,
} from "../menu/menu-direction";
import {
  ON_SCREEN_KEYBOARD_BINDINGS,
  type TOnScreenKeyboardCommand,
} from "../keyboard/keyboard-bindings";

export type TPageMenuCommand = Extract<
  TGamepadCommand,
  { kind: "menu_move" | "menu_activate" | "menu_back" | "menu_tab" | "menu_scroll" }
>;

export type TPageGamepadCommand =
  | TPageMenuCommand
  | { readonly kind: "preview_spin"; readonly radians: number }
  | TOnScreenKeyboardCommand;

export interface IPageGamepadState {
  /** The buttons held last frame. */
  held: ReadonlySet<GamepadButtonName>;
  /** The direction pointed, and when it next repeats. */
  menu: IMenuRepeatState;
}

export const INITIAL_PAGE_GAMEPAD_STATE: IPageGamepadState = Object.freeze({
  held: new Set<GamepadButtonName>(),
  menu: IDLE_MENU_REPEAT,
});

/**
 * The state to pick the pad up with — on coming back from the game, say —
 * so nothing held then counts as a press now, and a direction held then
 * waits to be pushed again.
 */
export function resumedPageGamepadState(snapshot: IGamepadSnapshot): IPageGamepadState {
  const direction = heldMenuDirection(snapshot);
  return {
    held: snapshot.held,
    menu: direction === null ? IDLE_MENU_REPEAT : { direction, repeatIn: Number.POSITIVE_INFINITY },
  };
}

const DPAD: ReadonlySet<GamepadButtonName> = new Set(Object.values(GAMEPAD_DPAD_BUTTONS));

function isPageMenuCommand(command: TGamepadCommand | undefined): command is TPageMenuCommand {
  return (
    command?.kind === "menu_activate" || command?.kind === "menu_back" || command?.kind === "menu_tab"
  );
}

export interface IPageGamepadFrame {
  state: IPageGamepadState;
  commands: TPageGamepadCommand[];
}

/** The pad's frame on a page; `keyboardOpen` while the on-screen keyboard is up. */
export function stepPageGamepad(
  previous: IPageGamepadState,
  snapshot: IGamepadSnapshot,
  keyboardOpen: boolean,
  deltaSeconds: number,
): IPageGamepadFrame {
  const pressed: GamepadButtonName[] = pressedButtons(previous.held, snapshot.held);
  const menu = stepMenuRepeat(previous.menu, heldMenuDirection(snapshot), true, deltaSeconds);
  const commands: TPageGamepadCommand[] = [];
  if (keyboardOpen) {
    if (menu.pulse) {
      commands.push({ kind: "keyboard_move", direction: menu.pulse });
    }
    for (const button of pressed) {
      const command: TOnScreenKeyboardCommand | undefined = ON_SCREEN_KEYBOARD_BINDINGS[button];
      if (command) {
        commands.push(command);
      }
    }
    return { state: { held: snapshot.held, menu: menu.state }, commands };
  }
  if (menu.pulse) {
    commands.push({ kind: "menu_move", direction: menu.pulse });
  }
  for (const button of pressed) {
    const command: TGamepadCommand | undefined = DPAD.has(button) ? undefined : GAMEPAD_MENU_BINDINGS[button];
    if (isPageMenuCommand(command)) {
      commands.push(command);
    }
  }
  const scroll: number = gamepadMenuScroll(snapshot.rightStick, deltaSeconds);
  if (scroll !== 0) {
    commands.push({ kind: "menu_scroll", pixels: scroll });
  }
  const spin: number = gamepadPreviewSpin(snapshot.rightStick, deltaSeconds);
  if (spin !== 0) {
    commands.push({ kind: "preview_spin", radians: spin });
  }
  return { state: { held: snapshot.held, menu: menu.state }, commands };
}
