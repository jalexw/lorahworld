// menu-dialogs.ts
//
// The HUD's menu dialogs — the inventory (I), the skills (K), the map (M),
// the crafting dialog (B), an open chest, the map editor's panel (P), a
// conversation with an NPC, the emote menu (G) and the players dialog (the
// touch menu's; holding Tab only peeks at the list, see usePlayerListStore) —
// as one notion. Each frees
// the mouse while it is open and owns the input: the game's controls
// (movement, combat, mining, the bow, the hotbar, the ability keys,
// opening the chat) pause while any is open, only one opens at a time,
// and the Escape that closes one must not open the game menu in the same
// breath. Every one of those checks asks here, so a new dialog is one
// entry in `MENU_DIALOG_STORES`.

import useInventoryOpenStore from "./useInventoryOpenStore";
import useSkillsOpenStore from "./useSkillsOpenStore";
import useMapOpenStore from "./useMapOpenStore";
import useChestDialogStore from "./useChestDialogStore";
import useCraftingDialogStore from "./useCraftingDialogStore";
import useMapEditorStore from "./useMapEditorStore";
import useNpcDialogStore from "./useNpcDialogStore";
import useEmoteMenuStore from "./useEmoteMenuStore";
import usePlayerListStore from "./usePlayerListStore";

/** What every menu dialog's store holds. */
export interface IMenuDialogState {
  open: boolean;
  /** When it last opened or closed (ms since the epoch). */
  lastStateModification: number;
}

interface IMenuDialogStore {
  /** `setOpen(false)` is how each closes on Escape (its dialog's `onOpenChange`). */
  getState: () => IMenuDialogState & { setOpen: (open: boolean) => void };
  subscribe: (listener: () => void) => () => void;
}

export const MENU_DIALOG_STORES = {
  inventory: useInventoryOpenStore,
  skills: useSkillsOpenStore,
  map: useMapOpenStore,
  chest: useChestDialogStore,
  crafting: useCraftingDialogStore,
  mapEditor: useMapEditorStore,
  npcDialog: useNpcDialogStore,
  emotes: useEmoteMenuStore,
  players: usePlayerListStore,
} as const satisfies Record<string, IMenuDialogStore>;

export type MenuDialogId = keyof typeof MENU_DIALOG_STORES;

export type MenuDialogStates = Readonly<Record<MenuDialogId, IMenuDialogState>>;

const MENU_DIALOG_IDS = Object.keys(MENU_DIALOG_STORES) as MenuDialogId[];

/** Whether any dialog but `except` is open. Pure. */
export function anyMenuDialogOpen(states: MenuDialogStates, except?: MenuDialogId): boolean {
  return MENU_DIALOG_IDS.some((id) => id !== except && states[id].open);
}

/** The dialog open (the first, should two ever be), or null. Pure. */
export function openMenuDialogIn(states: MenuDialogStates): MenuDialogId | null {
  return MENU_DIALOG_IDS.find((id) => states[id].open) ?? null;
}

/** Whether any dialog opened or closed less than `window_ms` before `now`. Pure. */
export function anyMenuDialogToggledWithin(
  states: MenuDialogStates,
  window_ms: number,
  now: number,
): boolean {
  return MENU_DIALOG_IDS.some(
    (id) => Math.abs(now - states[id].lastStateModification) < window_ms,
  );
}

/** Every menu dialog's current state, read from its store. */
export function readMenuDialogStates(): MenuDialogStates {
  const states = {} as Record<MenuDialogId, IMenuDialogState>;
  for (const id of MENU_DIALOG_IDS) {
    const { open, lastStateModification } = MENU_DIALOG_STORES[id].getState();
    states[id] = { open, lastStateModification };
  }
  return states;
}

/**
 * Whether a menu dialog is open (any but `except` — a dialog's own key
 * asks whether another one is in the way).
 */
export function isMenuDialogOpen(except?: MenuDialogId): boolean {
  return anyMenuDialogOpen(readMenuDialogStates(), except);
}

/** Whether a menu dialog opened or closed within the last `window_ms`. */
export function wasMenuDialogToggledRecently(window_ms: number, now: number = Date.now()): boolean {
  return anyMenuDialogToggledWithin(readMenuDialogStates(), window_ms, now);
}

/** Call `listener` whenever any menu dialog's store changes; returns the unsubscribe. */
export function subscribeMenuDialogs(listener: () => void): () => void {
  const unsubscribes = MENU_DIALOG_IDS.map((id) => MENU_DIALOG_STORES[id].subscribe(listener));
  return (): void => {
    for (const unsubscribe of unsubscribes) {
      unsubscribe();
    }
  };
}

/** The menu dialog open right now, or null. */
export function readOpenMenuDialog(): MenuDialogId | null {
  return openMenuDialogIn(readMenuDialogStates());
}

/**
 * Close whatever menu dialog is open, the way Escape closes it — a
 * gamepad's back button has no Escape to send. Whether one was.
 */
export function closeMenuDialogs(): boolean {
  let closed: boolean = false;
  for (const id of MENU_DIALOG_IDS) {
    const store = MENU_DIALOG_STORES[id].getState();
    if (store.open) {
      store.setOpen(false);
      closed = true;
    }
  }
  return closed;
}
