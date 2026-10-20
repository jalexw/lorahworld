import { create } from "zustand";
import type { SkillTreeId } from "@lorahworld/common/SkillTrees";

/**
 * Whether the skills dialog (the K key) is open. Mirrors the inventory
 * store's shape — the game loop reads `lastStateModification` so the Escape
 * that closes the dialog does not open the game menu in the same breath.
 * `requested_tree_id` is the tree something asked it to open on (studying
 * a grimoire opens its spell's tree); the dialog takes it on opening.
 */
export interface ISkillsOpenStore {
  open: boolean;
  lastStateModification: number;
  requested_tree_id: SkillTreeId | null;
  setOpen: (open: boolean) => void;
  toggleSkills: () => void;
  openOnTree: (tree_id: SkillTreeId) => void;
}

const useSkillsOpenStore = create<ISkillsOpenStore>((set) => ({
  open: false,
  lastStateModification: Date.now(),
  requested_tree_id: null,
  setOpen: (open: boolean) =>
    set({ open, lastStateModification: Date.now(), ...(open ? {} : { requested_tree_id: null }) }),
  toggleSkills: () =>
    set((state) => ({
      open: !state.open,
      lastStateModification: Date.now(),
      ...(state.open ? { requested_tree_id: null } : {}),
    })),
  openOnTree: (tree_id: SkillTreeId) =>
    set({ open: true, requested_tree_id: tree_id, lastStateModification: Date.now() }),
}));

export default useSkillsOpenStore;
