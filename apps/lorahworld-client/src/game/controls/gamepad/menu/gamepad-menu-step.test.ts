import { describe, expect, test } from "bun:test";
import { gamepadMenuCommands } from "./gamepad-menu-step";

const INVENTORY = { gameMenuOpen: false, openDialog: "inventory" as const, editsMap: false };

describe("gamepadMenuCommands", () => {
  test("a pulse moves the focus, before the presses' commands", () => {
    expect(gamepadMenuCommands(["south"], "left", INVENTORY)).toEqual([
      { kind: "menu_move", direction: "left" },
      { kind: "menu_activate" },
    ]);
  });

  test("the D-pad's presses are the pulses' business, not toggles", () => {
    // D-pad left opens crafting in the world; in crafting it only moves
    const crafting = { ...INVENTORY, openDialog: "crafting" as const };
    expect(gamepadMenuCommands(["dpadLeft"], null, crafting)).toEqual([]);
  });

  test("the button that opened a dialog closes it again", () => {
    expect(gamepadMenuCommands(["north"], null, INVENTORY)).toEqual([{ kind: "toggle_dialog", dialog: "inventory" }]);
    expect(gamepadMenuCommands(["back"], null, { ...INVENTORY, openDialog: "map" })).toEqual([
      { kind: "toggle_dialog", dialog: "map" },
    ]);
    // ...and another dialog's button does nothing over it
    expect(gamepadMenuCommands(["back"], null, INVENTORY)).toEqual([]);
  });

  test("start closes it all", () => {
    expect(gamepadMenuCommands(["start", "south"], "up", INVENTORY)).toEqual([{ kind: "close_dialogs" }]);
  });

  test("a conversation's own bindings come first: the D-pad and confirm pick replies", () => {
    const talking = { ...INVENTORY, openDialog: "npcDialog" as const };
    expect(gamepadMenuCommands(["south"], "down", talking)).toEqual([
      { kind: "npc_reply_highlight", direction: 1 },
      { kind: "npc_reply_choose" },
    ]);
    expect(gamepadMenuCommands(["east"], null, talking)).toEqual([{ kind: "menu_back" }]);
  });

  test("the game menu is worked like a dialog, with no dialog's own bindings", () => {
    const menu = { gameMenuOpen: true, openDialog: null, editsMap: false };
    expect(gamepadMenuCommands(["east", "leftBumper"], "right", menu)).toEqual([
      { kind: "menu_move", direction: "right" },
      { kind: "menu_back" },
      { kind: "menu_tab", direction: -1 },
    ]);
  });
});
