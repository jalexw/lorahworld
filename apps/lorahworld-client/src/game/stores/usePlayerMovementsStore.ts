"use client";

import type { PlayerMovementEvent } from "@lorahworld/common/player";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

export interface PlayerMovementsStoreItem
  extends Omit<PlayerMovementEvent, "type" | "username"> {}

export interface PlayerMovementsStoreState {
  player_positions: Record<string, PlayerMovementsStoreItem>;
}

export interface PlayerMovementsStoreActions {
  setPlayerMovement: (
    username: string,
    server_tick: number,
    server_timestamp: number,
    position: [number, number, number],
    velocity: [number, number, number],
    last_input_sequence?: number,
  ) => void;

  clearPlayerMovement: (username: string) => void;
}

export interface PlayerMovementsStore
  extends PlayerMovementsStoreState,
    PlayerMovementsStoreActions {}

export const usePlayerMovementsStore = create<PlayerMovementsStore>()(
  subscribeWithSelector((set) => ({
    player_positions: {},

    setPlayerMovement: (
      username: string,
      server_tick: number,
      server_timestamp: number,
      position: [number, number, number],
      velocity: [number, number, number],
      last_input_sequence?: number,
    ) =>
      set((state: PlayerMovementsStoreState) => ({
        player_positions: {
          ...state.player_positions,
          [username]: {
            server_tick,
            server_timestamp,
            position,
            velocity,
            last_input_sequence: last_input_sequence ?? 0,
          },
        },
      })),

    clearPlayerMovement: (username: string) =>
      set((state: PlayerMovementsStoreState) => {
        delete state.player_positions[username];
        return state;
      }),
  })),
);

export default usePlayerMovementsStore;
