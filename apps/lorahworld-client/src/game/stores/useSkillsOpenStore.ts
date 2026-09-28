import { create } from "zustand";

/**
 * Whether the skills dialog (the K key) is open. Mirrors the inventory
 * store's shape — the game loop reads `lastStateModification` so the Escape
 * that closes the dialog does not open the game menu in the same breath.
 */
export interface ISkillsOpenStore {
  open: boolean;
  lastStateModification: number;
  setOpen: (open: boolean) => void;
  toggleSkills: () => void;
}

const useSkillsOpenStore = create<ISkillsOpenStore>((set) => ({
  open: false,
  lastStateModification: Date.now(),
  setOpen: (open: boolean) => set({ open, lastStateModification: Date.now() }),
  toggleSkills: () =>
    set((state) => ({ open: !state.open, lastStateModification: Date.now() })),
}));

export default useSkillsOpenStore;
