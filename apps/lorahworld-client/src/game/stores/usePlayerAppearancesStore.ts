"use client";

import { create } from "zustand";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";

export interface PlayerSpawnLocationsStoreState {
  appearances: Record<string, PlayerAppearanceDefinition>;

  // Actions
  setPlayerAppearance: (
    username: string,
    appearance: PlayerAppearanceDefinition,
  ) => void;
}

export const usePlayerAppearancesStore = create<PlayerSpawnLocationsStoreState>(
  (set, get) => ({
    appearances: {},

    setPlayerAppearance: (
      username: string,
      appearance: PlayerAppearanceDefinition,
    ) =>
      set((state) => {
        state.appearances[username] = appearance;
        return state;
      }),
  }),
);

export default usePlayerAppearancesStore;
