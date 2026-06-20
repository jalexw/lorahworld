"use client";

import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import { create } from "zustand";

export interface IGameServerConfigStoreState {
  gameConfig: LorahworldServerConfig | null;
}

export interface IGameServerConfigStoreActions {
  saveGameConfig(settings: LorahworldServerConfig): void;
  clearGameConfig(): void;
}

interface IGameServerConfigStore extends IGameServerConfigStoreState, IGameServerConfigStoreActions {}

const useGameServerConfigStore = create<IGameServerConfigStore>()(
  (set) => ({
    gameConfig: null,
    saveGameConfig: (gameConfig: LorahworldServerConfig) => set({ gameConfig }),
    clearGameConfig: () => set({ gameConfig: null })
  }),
)

export default useGameServerConfigStore;
