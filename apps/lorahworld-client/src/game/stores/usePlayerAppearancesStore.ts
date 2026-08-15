"use client";

import { create } from "zustand";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import isValidUuid from "@/lib/isValidUuid";

export interface PlayerAppearancesStoreState {
  // User ID => Appearance
  appearances: Record<string, PlayerAppearanceDefinition>;

  // Actions
  setPlayerAppearance: (
    uid: string,
    appearance: PlayerAppearanceDefinition,
  ) => void;

  removePlayerAppearance: (uid: string) => void;
}

export const usePlayerAppearancesStore = create<PlayerAppearancesStoreState>(
  (set) => ({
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

      // A fresh record (rather than mutating in place) so subscribers are
      // notified — remote player models re-render from these entries.
      return set((state) => ({
        appearances: { ...state.appearances, [uid]: appearance },
      }));
    },

    removePlayerAppearance: (uid: string) =>
    {
      if (!isValidUuid(uid)) {
        throw new TypeError(
          "Expected first argument to removePlayerAppearance to be a valid user ID!",
          { cause: `Bad UUID: '${uid}'` }
        );
      }

      return set((state) => {
        const { [uid]: _removed, ...remaining } = state.appearances;
        return { appearances: remaining };
      });
    }
  }),
);

export default usePlayerAppearancesStore;
