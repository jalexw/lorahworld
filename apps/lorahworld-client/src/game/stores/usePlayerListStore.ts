import { create } from "zustand";

/**
 * The in-game player list, two ways: `peeking` while Tab is held — an
 * overlay to glance at, which takes neither the mouse nor the controls —
 * and `open` as a menu dialog (the touch menu's Players button), whose rows
 * offer a whisper. Only the dialog counts as a menu dialog (see
 * menu-dialogs.ts): `lastStateModification` follows it.
 */
export interface IPlayerListStore {
  peeking: boolean;
  open: boolean;
  lastStateModification: number;
  setPeeking: (peeking: boolean) => void;
  setOpen: (open: boolean) => void;
  togglePlayers: () => void;
}

const usePlayerListStore = create<IPlayerListStore>((set) => ({
  peeking: false,
  open: false,
  lastStateModification: Date.now(),
  setPeeking: (peeking: boolean) => set({ peeking }),
  setOpen: (open: boolean) => set({ open, lastStateModification: Date.now() }),
  togglePlayers: () =>
    set((state) => ({ open: !state.open, lastStateModification: Date.now() })),
}));

export default usePlayerListStore;
