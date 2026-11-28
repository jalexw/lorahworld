import { afterEach, describe, expect, test } from "bun:test";
import {
  anyMenuDialogOpen,
  anyMenuDialogToggledWithin,
  closeMenuDialogs,
  isMenuDialogOpen,
  openMenuDialogIn,
  readOpenMenuDialog,
  type MenuDialogStates,
} from "./menu-dialogs";
import useChestDialogStore from "./useChestDialogStore";
import useInventoryOpenStore from "./useInventoryOpenStore";
import useCraftingDialogStore from "./useCraftingDialogStore";
import useMapEditorStore from "./useMapEditorStore";
import useNpcDialogStore from "./useNpcDialogStore";

const closed = { open: false, lastStateModification: 0 };
const allClosed: MenuDialogStates = {
  inventory: closed,
  skills: closed,
  map: closed,
  chest: closed,
  crafting: closed,
  mapEditor: closed,
  npcDialog: closed,
  emotes: closed,
  players: closed,
};

afterEach(() => {
  useChestDialogStore.getState().closeChest();
  useInventoryOpenStore.getState().closeInventory();
  useCraftingDialogStore.getState().setOpen(false);
  useMapEditorStore.getState().setOpen(false);
  useNpcDialogStore.getState().closeDialog();
});

describe("menu dialogs", () => {
  test("any open dialog counts, except the one asking", () => {
    expect(anyMenuDialogOpen(allClosed)).toBeFalse();
    const chestOpen = { ...allClosed, chest: { open: true, lastStateModification: 0 } };
    expect(anyMenuDialogOpen(chestOpen)).toBeTrue();
    expect(anyMenuDialogOpen(chestOpen, "chest")).toBeFalse();
    expect(anyMenuDialogOpen(chestOpen, "inventory")).toBeTrue();
  });

  test("a dialog toggled within the window counts as recent", () => {
    const states = { ...allClosed, skills: { open: false, lastStateModification: 1_000 } };
    expect(anyMenuDialogToggledWithin(states, 275, 1_200)).toBeTrue();
    expect(anyMenuDialogToggledWithin(states, 275, 1_300)).toBeFalse();
  });

  test("the crafting dialog is a menu dialog too", () => {
    expect(isMenuDialogOpen()).toBeFalse();
    useCraftingDialogStore.getState().openAtStation("alchemy_table");
    expect(isMenuDialogOpen()).toBeTrue();
    expect(isMenuDialogOpen("crafting")).toBeFalse();
    expect(useCraftingDialogStore.getState().requested_station).toBe("alchemy_table");
    useCraftingDialogStore.getState().setOpen(false);
    expect(useCraftingDialogStore.getState().requested_station).toBeNull();
  });

  test("the map editor's panel is a menu dialog too", () => {
    expect(isMenuDialogOpen()).toBeFalse();
    useMapEditorStore.getState().togglePanel();
    expect(isMenuDialogOpen()).toBeTrue();
    expect(isMenuDialogOpen("mapEditor")).toBeFalse();
    useMapEditorStore.getState().togglePanel();
    expect(isMenuDialogOpen()).toBeFalse();
  });

  test("a conversation with an NPC is a menu dialog too: opened by the server's node, moved on without re-toggling", () => {
    expect(isMenuDialogOpen()).toBeFalse();
    useNpcDialogStore.getState().showNode({ npc_id: "wren", node_id: "greet", choices: [0, 1, 2] });
    expect(isMenuDialogOpen()).toBeTrue();
    expect(isMenuDialogOpen("npcDialog")).toBeFalse();
    const opened: number = useNpcDialogStore.getState().lastStateModification;
    useNpcDialogStore.getState().markAwaitingReply();
    useNpcDialogStore.getState().showNode({ npc_id: "wren", node_id: "where", choices: [0, 1] });
    expect(useNpcDialogStore.getState()).toMatchObject({
      awaiting_reply: false,
      lastStateModification: opened,
      shown: { node_id: "where" },
    });
    // The panel's own open/close only ever closes
    useNpcDialogStore.getState().setOpen(true);
    expect(useNpcDialogStore.getState().open).toBeTrue();
    useNpcDialogStore.getState().setOpen(false);
    expect(useNpcDialogStore.getState()).toMatchObject({ open: false, shown: null });
  });

  test("the live stores feed it: an open chest pauses the game's controls", () => {
    expect(isMenuDialogOpen()).toBeFalse();
    useChestDialogStore.getState().openChest([1, 2, 3]);
    expect(isMenuDialogOpen()).toBeTrue();
    expect(isMenuDialogOpen("chest")).toBeFalse();
    expect(useChestDialogStore.getState().cell).toEqual([1, 2, 3]);
    // The dialog's own onOpenChange(true) never opens it without a chest
    useChestDialogStore.getState().setOpen(false);
    expect(useChestDialogStore.getState()).toMatchObject({ open: false, cell: null });
    useChestDialogStore.getState().setOpen(true);
    expect(useChestDialogStore.getState().open).toBeFalse();
    useInventoryOpenStore.getState().openInventory();
    expect(isMenuDialogOpen("chest")).toBeTrue();
  });
});

describe("the open dialog, and closing it", () => {
  test("names the dialog open, or none", () => {
    expect(openMenuDialogIn(allClosed)).toBeNull();
    expect(openMenuDialogIn({ ...allClosed, map: { open: true, lastStateModification: 0 } })).toBe("map");
  });

  test("closes whatever is open the way Escape does, and says whether anything was", () => {
    expect(closeMenuDialogs()).toBeFalse();
    useChestDialogStore.getState().openChest([1, 2, 3]);
    expect(readOpenMenuDialog()).toBe("chest");
    expect(closeMenuDialogs()).toBeTrue();
    expect(readOpenMenuDialog()).toBeNull();
    expect(useChestDialogStore.getState().cell).toBeNull();
  });
});
