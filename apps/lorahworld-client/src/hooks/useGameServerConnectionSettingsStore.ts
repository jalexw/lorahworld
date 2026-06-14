"use client";

import type { GameServerConnectionSettingsFormData } from "@/lib/GameServerConnectionSettings";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface IGameServerConnectionSettingsStoreState {
  settings: GameServerConnectionSettingsFormData | undefined;
}

export interface IGameServerConnectionSettingsStoreActions {
  saveSettings(settings: GameServerConnectionSettingsFormData): void;
  clearSettings(): void;
}

interface IGameServerConnectionSettingsStore extends IGameServerConnectionSettingsStoreState, IGameServerConnectionSettingsStoreActions {}

const useGameServerConnectionSettingsStore = create<IGameServerConnectionSettingsStore>()(
  persist(
    (set) => ({
      settings: undefined,
      saveSettings: (settings: GameServerConnectionSettingsFormData) => set({ settings }),
      clearSettings: () => set({ settings: undefined })
    }),
    {
      name: "server-connection-settings",
      partialize: (state: IGameServerConnectionSettingsStore) => ({ settings: state.settings })
    }
  )
)

export default useGameServerConnectionSettingsStore;
