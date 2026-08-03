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
  removeCharacter(character_id: string): void;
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
  removeCharacter: (character_id: string): void => {
    set((state) => {
      if (state.characters === null) {
        return state;
      }
      return {
        characters: state.characters.filter(
          (c) => c.character_id !== character_id,
        ),
      };
    });
  },
}));

export { useMyCharactersStore, useMyCharactersStore as default };
