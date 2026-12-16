import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { closeMenuDialogs } from "@/stores/menu-dialogs";
import useInventoryOpenStore from "@/stores/useInventoryOpenStore";
import useMapOpenStore from "@/stores/useMapOpenStore";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useChatStore from "@/stores/useChatStore";
import useChestDialogStore from "@/stores/useChestDialogStore";
import useSkillsOpenStore from "@/stores/useSkillsOpenStore";
import { menuDialogToggleFor, openGameMenu, toggleMenuDialog } from "./menu-dialog-toggles";

// Other suites in the run share these stores: start each test from a clear screen
beforeEach(() => {
  closeMenuDialogs();
  useGameMenuOpenStore.getState().closeMenu();
});

afterEach(() => {
  useChestDialogStore.getState().closeChest();
  useInventoryOpenStore.getState().closeInventory();
  useMapOpenStore.getState().closeMap();
  useGameMenuOpenStore.getState().closeMenu();
  useChatStore.getState().closeChat();
});

describe("menuDialogToggleFor", () => {
  test("opens over the game, closes its own dialog", () => {
    expect(menuDialogToggleFor("map", null)).toEqual({ kind: "open" });
    expect(menuDialogToggleFor("map", "map")).toEqual({ kind: "close", dialog: "map" });
  });

  test("the inventory key closes an open chest; the others wait for it", () => {
    expect(menuDialogToggleFor("inventory", "chest")).toEqual({ kind: "close", dialog: "chest" });
    expect(menuDialogToggleFor("skills", "chest")).toBeNull();
    expect(menuDialogToggleFor("crafting", "chest")).toBeNull();
  });

  test("nothing over another dialog", () => {
    expect(menuDialogToggleFor("map", "inventory")).toBeNull();
    expect(menuDialogToggleFor("inventory", "map")).toBeNull();
    expect(menuDialogToggleFor("inventory", "npcDialog")).toBeNull();
  });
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

  test("the inventory key closes an open chest without opening the inventory", () => {
    useChestDialogStore.getState().openChest([1, 2, 3]);
    expect(toggleMenuDialog("skills")).toBeFalse();
    expect(useSkillsOpenStore.getState().open).toBeFalse();
    expect(toggleMenuDialog("inventory")).toBeTrue();
    expect(useChestDialogStore.getState().open).toBeFalse();
    expect(useChestDialogStore.getState().cell).toBeNull();
    expect(useInventoryOpenStore.getState().open).toBeFalse();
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
