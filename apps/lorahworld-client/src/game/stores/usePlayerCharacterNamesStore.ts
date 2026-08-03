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
}

export const usePlayerCharacterNamesStore = create<PlayerCharacterNamesStoreState>(
  (set, get) => ({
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

      return set((state: PlayerCharacterNamesStoreState) => {
        state.character_names[uid] = character_name;
        return state;
      });
    }
  }),
);

export default usePlayerCharacterNamesStore;
