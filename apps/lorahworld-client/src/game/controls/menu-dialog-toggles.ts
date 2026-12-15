// menu-dialog-toggles.ts
//
// What a menu key does — I, K, M, B, G, O, P, the touch menu row's buttons
// and a gamepad's: toggle a menu dialog by the one-dialog-at-a-time rules,
// open the game menu. Closing a dialog with its key hands the mouse back to
// looking around (the key press is the gesture the browser asks for);
// Escape closes one too, but leaves the mouse free.

import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useChatStore from "@/stores/useChatStore";
import useInventoryOpenStore from "@/stores/useInventoryOpenStore";
import useSkillsOpenStore from "@/stores/useSkillsOpenStore";
import useCraftingDialogStore from "@/stores/useCraftingDialogStore";
import useMapOpenStore from "@/stores/useMapOpenStore";
import useEmoteMenuStore from "@/stores/useEmoteMenuStore";
import usePlayerListStore from "@/stores/usePlayerListStore";
import useMapEditorStore from "@/stores/useMapEditorStore";
import {
  MENU_DIALOG_STORES,
  isMenuDialogOpen,
  readOpenMenuDialog,
  type MenuDialogId,
} from "@/stores/menu-dialogs";
import { requestGamePointerLock } from "./game-canvas-pointer-lock";

/** The menu dialogs a control opens and closes again (a chest, a station or a conversation is opened by aiming). */
export type ToggledMenuDialogId = Extract<
  MenuDialogId,
  "inventory" | "skills" | "crafting" | "map" | "emotes" | "players" | "mapEditor"
>;

const TOGGLES: Readonly<Record<ToggledMenuDialogId, () => void>> = {
  inventory: () => useInventoryOpenStore.getState().toggleInventory(),
  skills: () => useSkillsOpenStore.getState().toggleSkills(),
  crafting: () => useCraftingDialogStore.getState().toggleCrafting(),
  map: () => useMapOpenStore.getState().toggleMap(),
  emotes: () => useEmoteMenuStore.getState().toggleEmotes(),
  players: () => usePlayerListStore.getState().togglePlayers(),
  mapEditor: () => useMapEditorStore.getState().togglePanel(),
};

/** Free a locked mouse for a dialog opening, as the menu keys do. */
function releasePointerLock(): void {
  if (typeof document !== "undefined" && document.pointerLockElement) {
    document.exitPointerLock();
  }
}

/**
 * The dialogs opened by aiming that a menu key closes as if they were its
 * own: the inventory's closes an open chest, whose dialog is the inventory
 * beside the chest's slots.
 */
const ALSO_CLOSES: Readonly<Partial<Record<ToggledMenuDialogId, readonly MenuDialogId[]>>> = {
  inventory: ["chest"],
};

/** What a menu key does: open its dialog, or close the one open. */
export type MenuDialogToggle =
  | { readonly kind: "open" }
  | { readonly kind: "close"; readonly dialog: MenuDialogId };

/**
 * What the key for `id` does with `open` (the dialog open now, or null) on
 * screen: opens its dialog, closes it — or a dialog it also closes —, or
 * nothing while another dialog is in the way (one at a time: that one
 * closes first). Pure.
 */
export function menuDialogToggleFor(
  id: ToggledMenuDialogId,
  open: MenuDialogId | null,
): MenuDialogToggle | null {
  if (open === null) {
    return { kind: "open" };
  }
  if (open === id || ALSO_CLOSES[id]?.includes(open)) {
    return { kind: "close", dialog: open };
  }
  return null;
}

/**
 * Open the dialog, or close it if it is open (taking the pointer lock back
 * — not with the touch controls or a gamepad, which have none) — unless
 * the game menu or another dialog is in the way. Whether it toggled.
 */
export function toggleMenuDialog(id: ToggledMenuDialogId): boolean {
  if (useGameMenuOpenStore.getState().open) {
    return false;
  }
  const toggle = menuDialogToggleFor(id, readOpenMenuDialog());
  if (!toggle) {
    return false;
  }
  if (toggle.kind === "open") {
    releasePointerLock();
    TOGGLES[id]();
  } else {
    MENU_DIALOG_STORES[toggle.dialog].getState().setOpen(false);
    requestGamePointerLock();
  }
  return true;
}

/** Open the game menu — not over a menu dialog or the chat input. Whether it opened. */
export function openGameMenu(): boolean {
  if (isMenuDialogOpen() || useChatStore.getState().open) {
    return false;
  }
  useGameMenuOpenStore.getState().openMenu();
  return true;
}
