"use client";

import isValidUuid from "@/lib/isValidUuid";
import type { PlayerStateUpdatedEvent } from "@lorahworld/common/player";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

export interface PlayerStatesStoreItem
  extends Omit<PlayerStateUpdatedEvent, "type" | "uid"> {}

export interface PlayerStatesStoreState {
  player_states: Record<string, PlayerStatesStoreItem>;
}

export interface PlayerMovementsStoreActions {
  setPlayerState: (
    uid: string,
    server_tick: number,
    health: number,
    mana: number,
  ) => void;

  clearPlayerState: (uid: string) => void;
}

export interface PlayerStatesStore
  extends PlayerStatesStoreState,
    PlayerMovementsStoreActions {}

export const usePlayerStatesStore = create<PlayerStatesStore>()(
  subscribeWithSelector((set) => ({
    player_states: {},
    setPlayerState: (
      uid: string,
      server_tick: number,
      health: number,
      mana: number,
    ) => {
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
            mana,
            server_tick,
          },
        },
      }))
    },

    clearPlayerState: (uid: string) => {
      if (!isValidUuid(uid)) {
        throw new TypeError(
          "Expected first argument to clearPlayerState to be a valid user ID!",
          { cause: `Bad UUID: '${uid}'` }
        );
      }
      return set((state: PlayerStatesStoreState) => {
        const { [uid]: _removed, ...remaining } = state.player_states;
        return { player_states: remaining };
      });
    }
  })),
);

export default usePlayerStatesStore;
