"use client";

import type { Character } from "@lorahworld/common/player";
import { create } from "zustand";

interface IMyCharactersStoreState {
  // null until the first myCharacters response arrives from the game server
  characters: readonly Character[] | null;
}

interface IMyCharactersStoreActions {
  setCharacters(characters: readonly Character[]): void;
  upsertCharacter(character: Character): void;
}

interface IMyCharactersStore
  extends IMyCharactersStoreState,
    IMyCharactersStoreActions {}

/** The authenticated user's characters, as reported by the game server. */
const useMyCharactersStore = create<IMyCharactersStore>()((set) => ({
  characters: null,
  setCharacters: (characters: readonly Character[]): void => {
    set({ characters });
  },
  upsertCharacter: (character: Character): void => {
    set((state) => {
      const existing = state.characters ?? [];
      const withoutCharacter = existing.filter(
        (c) => c.character_id !== character.character_id,
      );
      return { characters: [...withoutCharacter, character] };
    });
  },
}));

export { useMyCharactersStore, useMyCharactersStore as default };
