"use client";

import type { Character } from "@lorahworld/common/player";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface ISelectedCharacterStore {
  // The character the user picked in the lobby to play as. Persisted so a
  // refresh (or navigating straight to /game/play) keeps the selection.
  character: Character | null;
  selectCharacter: (character: Character) => void;
  clearSelectedCharacter: () => void;
  /** Keep the selection in sync when the server reports an updated character. */
  syncCharacter: (character: Character) => void;
  /** Drop the selection when the server reports the character was deleted. */
  forgetCharacter: (character_id: string) => void;
}

const selectedCharacterLocalStorageKey =
  "selected-character" as const satisfies string;

const useSelectedCharacterStore = create<ISelectedCharacterStore>()(
  persist(
    (set, get) => ({
      character: null,
      selectCharacter: (character: Character): void => {
        set({ character });
      },
      clearSelectedCharacter: (): void => {
        set({ character: null });
      },
      syncCharacter: (character: Character): void => {
        const selected = get().character;
        if (selected && selected.character_id === character.character_id) {
          set({ character });
        }
      },
      forgetCharacter: (character_id: string): void => {
        const selected = get().character;
        if (selected && selected.character_id === character_id) {
          set({ character: null });
        }
      },
    }),
    {
      name: selectedCharacterLocalStorageKey,
      version: 1,
    },
  ),
);

export { useSelectedCharacterStore, useSelectedCharacterStore as default };
