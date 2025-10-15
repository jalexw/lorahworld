"use client";

import type { PlayerMovementEvent } from "@lorahworld/common/player";
import { create } from "zustand";

export interface PlayerMovementsStoreState {
  player_positions: Record<
    string,
    Omit<PlayerMovementEvent, "type" | "username">
  >;

  // Actions
  setPlayerMovement: (
    username: string,
    server_tick: number,
    position: [number, number, number],
    velocity: [number, number, number],
  ) => void;
}

export const usePlayerSpawnLocationsStore = create<PlayerMovementsStoreState>(
  (set, get) => ({
    player_positions: {},

    setPlayerMovement: (
      username: string,
      server_tick: number,
      position: [number, number, number],
      velocity: [number, number, number],
    ) =>
      set((state) => {
        state.player_positions[username] = {
          server_tick,
          position,
          velocity,
        };
        return state;
      }),
  }),
);

export default usePlayerSpawnLocationsStore;
