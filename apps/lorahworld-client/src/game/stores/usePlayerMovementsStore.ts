"use client";

import type { PlayerMovementEvent } from "@lorahworld/common/player";
import { create } from "zustand";

export interface PlayerMovementsStoreItem
  extends Omit<PlayerMovementEvent, "type" | "username"> {}

export interface PlayerMovementsStoreState {
  player_positions: Record<string, PlayerMovementsStoreItem>;

  // Actions
  setPlayerMovement: (
    username: string,
    server_tick: number,
    position: [number, number, number],
    velocity: [number, number, number],
  ) => void;

  clearPlayerMovement: (username: string) => void;
}

export const usePlayerMovementsStore = create<PlayerMovementsStoreState>(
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
        } satisfies PlayerMovementsStoreItem;
        return state;
      }),
    clearPlayerMovement: (username: string) =>
      set((state) => {
        delete state.player_positions[username];
        return state;
      }),
  }),
);

export default usePlayerMovementsStore;
