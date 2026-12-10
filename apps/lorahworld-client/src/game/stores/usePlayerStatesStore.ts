"use client";

import isValidUuid from "@/lib/isValidUuid";
import type {
  PlayerStateUpdatedEvent,
  PlayerStatusEffectWire,
} from "@lorahworld/common/player";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

/**
 * What the server broadcasts about a player whenever it changes (and to a
 * client that has just come into range of them): health and mana with
 * their (stat-scaled, so per-player) maximums, the player's stat block,
 * their friction multiplier (1 unless a spell/ability has changed it), the
 * status effects on them (haste, a barrier, water walking…) and their game
 * mode (absent in survival).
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
 * `next`. The stat block rides on every state broadcast but rarely changes;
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

/**
 * `previous` when it lists the same status effects (same effect, expiry and
 * magnitude, in order) as `next`, else `next`: the list rides on every
 * tick's broadcast while a spell lasts, and keeping its identity lets the
 * HUD and prediction skip work until it really changes. Undefined for none.
 */
export function reuseStatusEffectsIfEqual(
  previous: PlayerStatusEffectWire[] | undefined,
  next: PlayerStatusEffectWire[] | undefined,
): PlayerStatusEffectWire[] | undefined {
  if (!next || next.length === 0) {
    return undefined;
  }
  if (
    previous &&
    previous.length === next.length &&
    previous.every(
      (effect, index) =>
        effect.effect_id === next[index]!.effect_id &&
        effect.expires_tick === next[index]!.expires_tick &&
        effect.magnitude === next[index]!.magnitude,
    )
  ) {
    return previous;
  }
  return next;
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
            status_effects: reuseStatusEffectsIfEqual(
              state.player_states[uid]?.status_effects,
              playerState.status_effects,
            ),
            game_mode: playerState.game_mode,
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
