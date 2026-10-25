"use client";

// usePlayerHeldItemsStore.ts
//
// What every other player holds in their hand, as the server last
// announced (`playerHeldItemUpdated`), so their rigs carry it — the sword,
// the staff, the torch and its light. The local player's own hand follows
// the hotbar directly (`useEquippedItem`). Changes only when someone
// switches items, never per tick. World-scoped: cleared with the world
// session, and a player who leaves takes their entry with them.

import { create } from "zustand";
import type { ItemTypeId } from "@lorahworld/common/Inventory";

export interface PlayerHeldItemsStoreState {
  /** uid => the item type in their hand (null: empty-handed). */
  held: Record<string, ItemTypeId | null>;
  setPlayerHeldItem: (uid: string, item_type_id: ItemTypeId | null) => void;
  removePlayerHeldItem: (uid: string) => void;
  clearHeldItems: () => void;
}

export const usePlayerHeldItemsStore = create<PlayerHeldItemsStoreState>((set) => ({
  held: {},
  setPlayerHeldItem: (uid: string, item_type_id: ItemTypeId | null) =>
    set((state) =>
      state.held[uid] === item_type_id ? state : { held: { ...state.held, [uid]: item_type_id } },
    ),
  removePlayerHeldItem: (uid: string) =>
    set((state) => {
      if (!(uid in state.held)) {
        return state;
      }
      const { [uid]: _removed, ...remaining } = state.held;
      return { held: remaining };
    }),
  clearHeldItems: () => set({ held: {} }),
}));

/** What one player holds (null until the server says they hold anything). */
export function usePlayerHeldItem(uid: string): ItemTypeId | null {
  return usePlayerHeldItemsStore((state) => state.held[uid] ?? null);
}

export default usePlayerHeldItemsStore;
