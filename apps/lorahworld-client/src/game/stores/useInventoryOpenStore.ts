import { create } from "zustand";

/**
 * Whether the inventory menu (the I key) is open. Mirrors the game menu
 * store's shape — the game loop reads `lastStateModification` to keep a
 * held Escape from closing the inventory and opening the game menu in the
 * same breath.
 */
export interface IInventoryOpenStore {
  open: boolean;
  lastStateModification: number;
  setOpen: (open: boolean) => void;
  openInventory: () => void;
  closeInventory: () => void;
  toggleInventory: () => void;
}

const useInventoryOpenStore = create<IInventoryOpenStore>((set) => ({
  open: false,
  lastStateModification: Date.now(),
  setOpen: (open: boolean) => set({ open, lastStateModification: Date.now() }),
  openInventory: () => set({ open: true, lastStateModification: Date.now() }),
  closeInventory: () => set({ open: false, lastStateModification: Date.now() }),
  toggleInventory: () =>
    set((state) => ({ open: !state.open, lastStateModification: Date.now() })),
}));

export default useInventoryOpenStore;
