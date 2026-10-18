"use client";

import isValidUuid from "@/lib/isValidUuid";
import type { PlayerStateUpdatedEvent } from "@lorahworld/common/player";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

/**
 * What the server broadcasts about a player each tick: health and mana with
 * their (stat-scaled, so per-player) maximums, the player's stat block, and
 * their friction multiplier (1 unless a spell/ability has changed it).
 */
export interface PlayerStatesStoreItem
  extends Omit<PlayerStateUpdatedEvent, "type" | "uid"> {}

export interface PlayerStatesStoreState {
  player_states: Record<string, PlayerStatesStoreItem>;
}

export interface PlayerMovementsStoreActions {
  setPlayerState: (uid: string, playerState: PlayerStatesStoreItem) => void;

  clearPlayerState: (uid: string) => void;

  /** Forget every player's state — for leaving a world entirely. */
  clearAllPlayerStates: () => void;
}

export interface PlayerStatesStore
  extends PlayerStatesStoreState,
    PlayerMovementsStoreActions {}

/**
 * `previous` when it holds exactly the same keys and values as `next`, else
 * `next`. The stat block rides on every tick's broadcast but rarely changes;
 * keeping its identity lets selectors that read it skip re-rendering.
 */
export function reuseIfShallowEqual<T extends Record<string, unknown>>(
  previous: T | undefined,
  next: T,
): T {
  if (!previous) {
    return next;
  }
  const previousKeys = Object.keys(previous);
  if (previousKeys.length !== Object.keys(next).length) {
    return next;
  }
  for (const key of previousKeys) {
    if (!Object.is(previous[key], next[key])) {
      return next;
    }
  }
  return previous;
}

export const usePlayerStatesStore = create<PlayerStatesStore>()(
  subscribeWithSelector((set) => ({
    player_states: {},
    setPlayerState: (uid: string, playerState: PlayerStatesStoreItem) => {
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
            server_tick: playerState.server_tick,
            health: playerState.health,
            max_health: playerState.max_health,
            mana: playerState.mana,
            max_mana: playerState.max_mana,
            stats: reuseIfShallowEqual(
              state.player_states[uid]?.stats,
              playerState.stats,
            ),
            friction_multiplier: playerState.friction_multiplier,
            health_regen_remaining: playerState.health_regen_remaining,
            breath: playerState.breath,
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
    },

    clearAllPlayerStates: () => set({ player_states: {} }),
  })),
);

export default usePlayerStatesStore;
