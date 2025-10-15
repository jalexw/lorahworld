"use client";

import { create } from "zustand";

export interface PlayerSpawnLocationsStoreState {
  spawn_locations: Record<string, [number, number, number]>;

  // Actions
  setSpawnLocation: (
    username: string,
    spawn_location: [number, number, number],
  ) => void;
}

export const usePlayerSpawnLocationsStore =
  create<PlayerSpawnLocationsStoreState>((set, get) => ({
    spawn_locations: {},

    setSpawnLocation: (
      username: string,
      spawn_location: [number, number, number],
    ) =>
      set((state) => {
        state.spawn_locations[username] = spawn_location;
        return state;
      }),
  }));

export default usePlayerSpawnLocationsStore;
