"use client";

import { create } from "zustand";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type Position from "@/lib/Position";

export interface PositionStoreState {
  initialSpawnLocation: Position | null;
  setInitialSpawnLocation: (location: Position) => void;
}

export const useInitialSpawnLocationStore = create<PositionStoreState>((set, get) => ({
  initialSpawnLocation: null,
  setInitialSpawnLocation: (location: Position) => set({ initialSpawnLocation: location }),
}));

export default useInitialSpawnLocationStore;
