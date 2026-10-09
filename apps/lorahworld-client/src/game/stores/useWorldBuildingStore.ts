"use client";

// useWorldBuildingStore.ts
//
// Whether the current world lets players change its blocks — place, break,
// till, sow — mirrored off the server's per-tick `timeSync` by
// TimeSyncProvider (only written when it changes). The block controls read
// it so they never start a break or show a placement the server would
// refuse (a dungeon's walls, a world an admin closed with /building).
// Unknown (before the first timeSync) counts as allowed: the server is the
// judge either way.

import { create } from "zustand";
import type { BuildingSetting } from "@lorahworld/common/WorldDefinition";

export interface WorldBuildingStore {
  /** The world's building setting, or null before the first timeSync. */
  building: BuildingSetting | null;
  /** Record a timeSync's building setting; a no-op when nothing changed. */
  syncFromServer: (building: BuildingSetting) => void;
  clear: () => void;
}

export const useWorldBuildingStore = create<WorldBuildingStore>()((set, get) => ({
  building: null,
  syncFromServer: (building: BuildingSetting): void => {
    if (get().building !== building) {
      set({ building });
    }
  },
  clear: (): void => set({ building: null }),
}));

/** Whether the local player may place, break, till or sow in this world. */
export function isWorldBuildingEnabled(): boolean {
  return useWorldBuildingStore.getState().building !== "disabled";
}

export default useWorldBuildingStore;
