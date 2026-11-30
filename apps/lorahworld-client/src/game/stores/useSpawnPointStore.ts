"use client";

// useSpawnPointStore.ts
//
// Where the local player wakes in the world they are in: the cell of the
// bed they made their spawn point (`spawnPointUpdated`), or null for the
// world's spawn. The crosshair's bed hint reads it ("Your bed"). Cleared
// with the world session.

import { create } from "zustand";
import type { BlockCellPosition } from "@lorahworld/common/Blocks";

export interface SpawnPointStore {
  position: BlockCellPosition | null;
  setSpawnPoint: (position: BlockCellPosition | null) => void;
  clearSpawnPoint: () => void;
}

export const useSpawnPointStore = create<SpawnPointStore>()((set) => ({
  position: null,
  setSpawnPoint: (position: BlockCellPosition | null) =>
    set({ position: position ? [position[0], position[1], position[2]] : null }),
  clearSpawnPoint: () => set({ position: null }),
}));

export default useSpawnPointStore;
