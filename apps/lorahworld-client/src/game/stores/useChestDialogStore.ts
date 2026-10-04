import { create } from "zustand";
import type { BlockCellPosition } from "@lorahworld/common/Blocks";

/**
 * The chest dialog: which chest (its cell) is open, or none. Opened by a
 * right click on a chest (see `game/chests/chest-right-click.ts`); its
 * contents are not kept here but read live from the chest block in the
 * blocks store, which every `blockUpdated` keeps current. Mirrors the
 * inventory store's shape — `open` and `lastStateModification` — so it
 * counts as one of the menu dialogs (see `menu-dialogs.ts`): it frees the
 * mouse, pauses the game's controls and keeps the Escape that closes it
 * from opening the game menu in the same breath.
 */
export interface IChestDialogStore {
  open: boolean;
  /** The open chest's cell; null while the dialog is closed. */
  cell: BlockCellPosition | null;
  lastStateModification: number;
  openChest: (cell: BlockCellPosition) => void;
  closeChest: () => void;
  /** The dialog's own open/close (Escape, the close button): only closes. */
  setOpen: (open: boolean) => void;
}

const useChestDialogStore = create<IChestDialogStore>((set, get) => ({
  open: false,
  cell: null,
  lastStateModification: Date.now(),
  openChest: (cell: BlockCellPosition) =>
    set({ open: true, cell: [cell[0], cell[1], cell[2]], lastStateModification: Date.now() }),
  closeChest: () => {
    if (get().open) {
      set({ open: false, cell: null, lastStateModification: Date.now() });
    }
  },
  setOpen: (open: boolean) => {
    if (!open) {
      get().closeChest();
    }
  },
}));

export default useChestDialogStore;
