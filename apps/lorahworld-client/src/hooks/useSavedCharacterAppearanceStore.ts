"use client";

import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface ISavedCharacterAppearanceStore {
  appearance: PlayerAppearanceDefinition | undefined;
  saveAppearance: (appearance: PlayerAppearanceDefinition) => void;
}

const savedCharacterAppearanceLocalStorageKey =
  "saved-character-appearance" as const satisfies string;

const useSavedCharacterAppearanceStore =
  create<ISavedCharacterAppearanceStore>()(
    persist(
      (set, get) => ({
        appearance: undefined,
        saveAppearance: (appearance: PlayerAppearanceDefinition): void => {
          set({ appearance });
        },
      }),
      {
        name: savedCharacterAppearanceLocalStorageKey,
      },
    ),
  );

export {
  useSavedCharacterAppearanceStore,
  useSavedCharacterAppearanceStore as default,
};
