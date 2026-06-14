"use client";

import { create } from "zustand";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import isValidUuid from "@/lib/isValidUuid";

export interface PlayerSpawnLocationsStoreState {
  // User ID => Appearance
  appearances: Record<string, PlayerAppearanceDefinition>;

  // Actions
  setPlayerAppearance: (
    uid: string,
    appearance: PlayerAppearanceDefinition,
  ) => void;
}

export const usePlayerAppearancesStore = create<PlayerSpawnLocationsStoreState>(
  (set, get) => ({
    appearances: {},

    setPlayerAppearance: (
      uid: string,
      appearance: PlayerAppearanceDefinition,
    ) =>
    {
      if (!isValidUuid(uid)) {
        throw new TypeError(
          "Expected first argument to setPlayerAppearance to be a valid user ID!",
          { cause: `Bad UUID: '${uid}'` }
        );
      }

      return set((state) => {
        state.appearances[uid] = appearance;
        return state;
      });
    }
  }),
);

export default usePlayerAppearancesStore;
