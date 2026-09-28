"use client";

import { create } from "zustand";

export interface IItemAbilitySelectionStore {
  /**
   * Which of each weapon's abilities is in hand, by the weapon's item id
   * (an index into `listItemAbilityOptions`; absent = its own ability).
   * Client-side only: the server checks whatever is used against the
   * weapon, so the choice is just remembered here per weapon — switching to
   * another staff and back finds the spell left selected.
   */
  selected: Record<string, number>;
  select: (item_id: string, index: number) => void;
  clear: () => void;
}

export const useItemAbilitySelectionStore = create<IItemAbilitySelectionStore>((set) => ({
  selected: {},
  select: (item_id: string, index: number): void =>
    set((state) => ({ selected: { ...state.selected, [item_id]: index } })),
  clear: (): void => set({ selected: {} }),
}));

export default useItemAbilitySelectionStore;
