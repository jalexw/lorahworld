// menu-dialog-toggles.ts
//
// What a menu key does, for the controls that have no keyboard event to
// hang the key binding on — the touch menu row's buttons and a gamepad's:
// toggle a menu dialog by the bindings' one-dialog-at-a-time rules, open
// the game menu. The keys' own hooks (use*KeyBindings) follow the same
// rules around their key events.

import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import useChatStore from "@/stores/useChatStore";
import useInventoryOpenStore from "@/stores/useInventoryOpenStore";
import useSkillsOpenStore from "@/stores/useSkillsOpenStore";
import useCraftingDialogStore from "@/stores/useCraftingDialogStore";
import useMapOpenStore from "@/stores/useMapOpenStore";
import useEmoteMenuStore from "@/stores/useEmoteMenuStore";
import usePlayerListStore from "@/stores/usePlayerListStore";
import useMapEditorStore from "@/stores/useMapEditorStore";
import { MENU_DIALOG_STORES, isMenuDialogOpen, type MenuDialogId } from "@/stores/menu-dialogs";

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
 * Open the dialog, or close it if it is open — unless the game menu or
 * another dialog is in the way (one at a time: that one closes first).
 * Whether it toggled.
 */
export function toggleMenuDialog(id: ToggledMenuDialogId): boolean {
  if (useGameMenuOpenStore.getState().open || isMenuDialogOpen(id)) {
    return false;
  }
  if (!MENU_DIALOG_STORES[id].getState().open) {
    releasePointerLock();
  }
  TOGGLES[id]();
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
