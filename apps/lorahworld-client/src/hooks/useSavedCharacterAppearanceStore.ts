"use client";

import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface ISavedCharacterAppearanceStore {
  appearance: PlayerAppearanceDefinition | undefined;
  saveAppearanceToLocalStorage: (appearance: PlayerAppearanceDefinition) => void;
}

const savedCharacterAppearanceLocalStorageKey =
  "saved-character-appearance" as const satisfies string;

const useSavedCharacterAppearanceStore =
  create<ISavedCharacterAppearanceStore>()(
    persist(
      (set, get) => ({
        appearance: undefined,
        saveAppearanceToLocalStorage: (appearance: PlayerAppearanceDefinition): void => {
          set({ appearance });
        },
      }),
      {
        name: savedCharacterAppearanceLocalStorageKey,
        version: 1
      },
    ),
  );

export {
  useSavedCharacterAppearanceStore,
  useSavedCharacterAppearanceStore as default,
};
