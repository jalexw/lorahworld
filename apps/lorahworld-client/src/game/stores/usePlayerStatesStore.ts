"use client";

import type { PlayerStateUpdatedEvent } from "@lorahworld/common/player";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

export interface PlayerStatesStoreItem
  extends Omit<PlayerStateUpdatedEvent, "type" | "username" | "uid"> {}

export interface PlayerStatesStoreState {
  player_states: Record<string, PlayerStatesStoreItem>;
}

export interface PlayerMovementsStoreActions {
  setPlayerState: (
    username: string,
    server_tick: number,
    health: number,
  ) => void;
}

export interface PlayerStatesStore
  extends PlayerStatesStoreState,
    PlayerMovementsStoreActions {}

export const usePlayerStatesStore = create<PlayerStatesStore>()(
  subscribeWithSelector((set) => ({
    player_states: {},
    setPlayerState: (username: string, server_tick: number, health: number) =>
      set((state: PlayerStatesStoreState) => ({
        player_states: {
          ...state.player_states,
          [username]: {
            health,
            server_tick,
          },
        },
      })),
  })),
);

export default usePlayerStatesStore;
