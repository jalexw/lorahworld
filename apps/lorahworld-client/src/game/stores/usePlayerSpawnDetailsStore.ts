"use client";

import { create } from "zustand";

export interface PlayerSpawnDetails {
  spawn_location: [number, number, number];
  spawn_time: number;
}

export function compareSpawnDetails(
  p1: PlayerSpawnDetails,
  p2: PlayerSpawnDetails,
): boolean {
  if (p1.spawn_time !== p2.spawn_time) {
    return false;
  }

  const l1 = p1.spawn_location;
  const l2 = p2.spawn_location;
  if (l1[0] !== l2[0] || l1[1] !== l2[1] || l1[2] !== l2[2]) {
    return false;
  }

  return true;
}

export interface PlayerSpawnLocationsStoreState {
  player_spawn_details: Record<string, PlayerSpawnDetails>;

  // Actions
  setSpawnDetails: (
    username: string,
    spawn_location: [number, number, number],
    spawn_time: number,
  ) => void;
}

export const usePlayerSpawnDetailsStore =
  create<PlayerSpawnLocationsStoreState>((set, get) => ({
    player_spawn_details: {},

    setSpawnDetails: (
      username: string,
      spawn_location: [number, number, number],
      spawn_time: number,
    ) =>
      set((state) => {
        state.player_spawn_details[username] = {
          spawn_location,
          spawn_time,
        };
        return state;
      }),
  }));

export default usePlayerSpawnDetailsStore;
