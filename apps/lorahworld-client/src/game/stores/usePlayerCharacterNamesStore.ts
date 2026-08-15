"use client";

import { create } from "zustand";
import isValidUuid from "@/lib/isValidUuid";

export interface PlayerCharacterNamesStoreState {
  // User ID => name of the character that user is playing
  character_names: Record<string, string | undefined>;

  // Actions
  setPlayerCharacterName: (
    uid: string,
    character_name: string,
  ) => void;

  removePlayerCharacterName: (uid: string) => void;
}

export const usePlayerCharacterNamesStore = create<PlayerCharacterNamesStoreState>(
  (set) => ({
    character_names: {},

    setPlayerCharacterName: (
      uid: string,
      character_name: string,
    ) =>
    {
      if (!isValidUuid(uid)) {
        throw new TypeError(
          "Expected first argument to setPlayerCharacterName to be a valid user ID!",
          { cause: `Bad UUID: '${uid}'` }
        );
      }

      // A fresh record (rather than mutating in place) so subscribers are
      // notified of the new name.
      return set((state) => ({
        character_names: { ...state.character_names, [uid]: character_name },
      }));
    },

    removePlayerCharacterName: (uid: string) =>
    {
      if (!isValidUuid(uid)) {
        throw new TypeError(
          "Expected first argument to removePlayerCharacterName to be a valid user ID!",
          { cause: `Bad UUID: '${uid}'` }
        );
      }

      return set((state) => {
        const { [uid]: _removed, ...remaining } = state.character_names;
        return { character_names: remaining };
      });
    }
  }),
);

export default usePlayerCharacterNamesStore;
