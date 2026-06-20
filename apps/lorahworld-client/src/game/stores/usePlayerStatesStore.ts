"use client";

import isValidUuid from "@/lib/isValidUuid";
import type { PlayerStateUpdatedEvent } from "@lorahworld/common/player";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

export interface PlayerStatesStoreItem
  extends Omit<PlayerStateUpdatedEvent, "type" | "username" | "uid" | "uid"> {}

export interface PlayerStatesStoreState {
  player_states: Record<string, PlayerStatesStoreItem>;
}

export interface PlayerMovementsStoreActions {
  setPlayerState: (
    uid: string,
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
    setPlayerState: (uid: string, server_tick: number, health: number) => {
      if (!isValidUuid(uid)) {
        throw new TypeError(
          "Expected first argument to setPlayerState to be a valid user ID!",
          { cause: `Bad UUID: '${uid}'` }
        );
      }
      return set((state: PlayerStatesStoreState) => ({
        player_states: {
          ...state.player_states,
          [uid]: {
            health,
            server_tick,
          },
        },
      }))
    }
  })),
);

export default usePlayerStatesStore;
