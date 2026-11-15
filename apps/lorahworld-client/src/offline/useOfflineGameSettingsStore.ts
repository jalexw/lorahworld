"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DEFAULT_OFFLINE_GAME_SETTINGS,
  type OfflineGameSettings,
} from "./offline-game-settings";

export interface IOfflineGameSettingsStore {
  settings: OfflineGameSettings;
  /**
   * The offline player's uid: minted once per browser and kept, so the
   * local server's player is the same one every session. It never leaves
   * the device.
   */
  uid: string | null;
  saveSettings: (settings: OfflineGameSettings) => void;
  /** The stored uid, minted first if this browser has none yet. */
  ensureUid: () => string;
}

/** The choices an offline game was last started with, kept in localStorage. */
const useOfflineGameSettingsStore = create<IOfflineGameSettingsStore>()(
  persist(
    (set, get) => ({
      settings: DEFAULT_OFFLINE_GAME_SETTINGS,
      uid: null,
      saveSettings: (settings: OfflineGameSettings): void => {
        set({ settings });
      },
      ensureUid: (): string => {
        const existing: string | null = get().uid;
        if (existing) {
          return existing;
        }
        const uid: string = crypto.randomUUID();
        set({ uid });
        return uid;
      },
    }),
    {
      name: "offline-game-settings",
      version: 1,
    },
  ),
);

export { useOfflineGameSettingsStore, useOfflineGameSettingsStore as default };
