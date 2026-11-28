import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { closeMenuDialogs } from "@/stores/menu-dialogs";
import useInventoryOpenStore from "@/stores/useInventoryOpenStore";
import useMapOpenStore from "@/stores/useMapOpenStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useChatStore from "@/stores/useChatStore";
import { openGameMenu, toggleMenuDialog } from "./menu-dialog-toggles";

// Other suites in the run share these stores: start each test from a clear screen
beforeEach(() => {
  closeMenuDialogs();
  useGameMenuOpenStore.getState().closeMenu();
});

afterEach(() => {
  useInventoryOpenStore.getState().closeInventory();
  useMapOpenStore.getState().closeMap();
  useGameMenuOpenStore.getState().closeMenu();
  useChatStore.getState().closeChat();
});

describe("toggleMenuDialog", () => {
  test("opens a dialog and closes it again", () => {
    expect(toggleMenuDialog("map")).toBeTrue();
    expect(useMapOpenStore.getState().open).toBeTrue();
    expect(toggleMenuDialog("map")).toBeTrue();
    expect(useMapOpenStore.getState().open).toBeFalse();
  });

  test("will not open over another dialog or the game menu", () => {
    toggleMenuDialog("inventory");
    expect(toggleMenuDialog("map")).toBeFalse();
    expect(useMapOpenStore.getState().open).toBeFalse();
    toggleMenuDialog("inventory");
    useGameMenuOpenStore.getState().openMenu();
    expect(toggleMenuDialog("map")).toBeFalse();
  });
});

describe("openGameMenu", () => {
  test("opens, but not over a dialog or the chat", () => {
    toggleMenuDialog("inventory");
    expect(openGameMenu()).toBeFalse();
    toggleMenuDialog("inventory");
    useChatStore.getState().openChat("");
    expect(openGameMenu()).toBeFalse();
    useChatStore.getState().closeChat();
    expect(openGameMenu()).toBeTrue();
    expect(useGameMenuOpenStore.getState().open).toBeTrue();
  });
});
