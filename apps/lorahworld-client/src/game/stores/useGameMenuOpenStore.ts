import { create } from "zustand";

export interface IGameMenuOpenStore {
  open: boolean;
  lastStateModification: number;
  setOpen: (open: boolean) => void;
  openMenu: () => void;
  closeMenu: () => void;
}

const useGameMenuOpenStore = create<IGameMenuOpenStore>((set) => ({
  open: false,
  lastStateModification: Date.now(),
  setOpen: (open: boolean) => set({ open, lastStateModification: Date.now() }),
  openMenu: () => set({ open: true, lastStateModification: Date.now() }),
  closeMenu: () => set({ open: false, lastStateModification: Date.now() }),
}));

export default useGameMenuOpenStore;
