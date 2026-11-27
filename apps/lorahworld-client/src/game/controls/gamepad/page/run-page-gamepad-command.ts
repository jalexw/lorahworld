"use client";

// run-page-gamepad-command.ts
//
// Carrying out the pad's commands on a page: the menu commands in the page
// scope (`menu/menu-focus.ts` — a text field confirmed opens the on-screen
// keyboard), the preview's turn, the on-screen keyboard's keys. One
// handler per command kind, so an unhandled kind is a type error.

import {
  activateMenuFocus,
  backOutOfMenu,
  moveMenuFocus,
  scrollMenu,
  switchMenuTab,
  type IMenuActionScope,
} from "../menu/menu-focus";
import { PAGE_MENU_SCOPE } from "../menu/menu-layer";
import useOnScreenKeyboardStore from "../keyboard/useOnScreenKeyboardStore";
import {
  closeOnScreenKeyboard,
  typeKeyboardCursorKey,
  typeKeyboardKey,
} from "../keyboard/keyboard-actions";
import { spinGamepadPreview } from "./gamepad-preview-spin";
import type { TPageGamepadCommand } from "./page-gamepad-step";

/** The pages' scope: the page is the layer with no dialog open, and a text field opens the keyboard. */
export const PAGE_ACTION_SCOPE: IMenuActionScope = Object.freeze({
  ...PAGE_MENU_SCOPE,
  typeInto: (field: HTMLInputElement | HTMLTextAreaElement): void =>
    useOnScreenKeyboardStore.getState().open(field),
});

type CommandHandlers = {
  readonly [K in TPageGamepadCommand["kind"]]: (command: Extract<TPageGamepadCommand, { kind: K }>) => void;
};

const HANDLERS: CommandHandlers = {
  menu_move: ({ direction }) => moveMenuFocus(direction, PAGE_ACTION_SCOPE),
  menu_activate: () => activateMenuFocus(PAGE_ACTION_SCOPE),
  menu_back: () => backOutOfMenu(),
  menu_tab: ({ direction }) => switchMenuTab(direction, PAGE_ACTION_SCOPE),
  menu_scroll: ({ pixels }) => scrollMenu(pixels, PAGE_ACTION_SCOPE),
  preview_spin: ({ radians }) => {
    spinGamepadPreview(radians);
  },
  keyboard_move: ({ direction }) => useOnScreenKeyboardStore.getState().move(direction),
  keyboard_press: () => typeKeyboardCursorKey(),
  keyboard_backspace: () => typeKeyboardKey({ kind: "backspace" }),
  keyboard_space: () => typeKeyboardKey({ kind: "space" }),
  keyboard_shift: () => typeKeyboardKey({ kind: "shift" }),
  keyboard_close: () => closeOnScreenKeyboard(),
};

/** Carry out a page command. */
export function runPageGamepadCommand(command: TPageGamepadCommand): void {
  const handler = HANDLERS[command.kind] as (command: TPageGamepadCommand) => void;
  handler(command);
}
