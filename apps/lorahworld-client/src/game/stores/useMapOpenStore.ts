import { create } from "zustand";

/**
 * Whether the full-screen map (the M key) is open. Mirrors the inventory
 * store's shape — the game loop reads `lastStateModification` so the Escape
 * that closes the map dialog does not open the game menu in the same breath.
 */
export interface IMapOpenStore {
  open: boolean;
  lastStateModification: number;
  setOpen: (open: boolean) => void;
  openMap: () => void;
  closeMap: () => void;
  toggleMap: () => void;
}

const useMapOpenStore = create<IMapOpenStore>((set) => ({
  open: false,
  lastStateModification: Date.now(),
  setOpen: (open: boolean) => set({ open, lastStateModification: Date.now() }),
  openMap: () => set({ open: true, lastStateModification: Date.now() }),
  closeMap: () => set({ open: false, lastStateModification: Date.now() }),
  toggleMap: () =>
    set((state) => ({ open: !state.open, lastStateModification: Date.now() })),
}));

export default useMapOpenStore;
