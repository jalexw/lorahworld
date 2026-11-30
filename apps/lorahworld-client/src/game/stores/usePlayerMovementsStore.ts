"use client";

import isValidUuid from "@/lib/isValidUuid";
import type { PlayerMovementEvent } from "@lorahworld/common/player";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

export interface PlayerMovementsStoreItem
  extends Omit<PlayerMovementEvent, "type" | "uid"> {
  /**
   * This client's clock (Date.now()) when the broadcast arrived, the basis
   * for carrying the player on by their velocity until the next one: the
   * server's own timestamp cannot be compared with our clock.
   */
  received_at_ms: number;
}

/** The sprint stamina a movement broadcast announces (see SprintStamina.ts). */
export type PlayerMovementStamina = Pick<
  PlayerMovementEvent,
  "stamina" | "max_stamina" | "stamina_exhausted"
>;

export interface PlayerMovementsStoreState {
  player_positions: Record<string, PlayerMovementsStoreItem>;
}

export interface PlayerMovementsStoreActions {
  setPlayerMovement: (
    uid: string,
    server_tick: number,
    server_timestamp: number,
    world: WorldId,
    position: [number, number, number],
    velocity: [number, number, number],
    last_input_sequence?: number,
    crouching?: boolean,
    sprinting?: boolean,
    stamina?: PlayerMovementStamina,
    swimming?: boolean,
  ) => void;

  clearPlayerMovement: (uid: string) => void;

  /**
   * Forget every player's movement — for leaving a world entirely (e.g. it
   * was deleted), so players who never rejoin do not linger as ghosts.
   */
  clearAllPlayerMovements: () => void;
}

export interface PlayerMovementsStore
  extends PlayerMovementsStoreState,
    PlayerMovementsStoreActions {}

export const usePlayerMovementsStore = create<PlayerMovementsStore>()(
  subscribeWithSelector((set) => ({
    player_positions: {},

    setPlayerMovement: (
      uid: string,
      server_tick: number,
      server_timestamp: number,
      world: WorldId,
      position: [number, number, number],
      velocity: [number, number, number],
      last_input_sequence?: number,
      crouching?: boolean,
      sprinting?: boolean,
      stamina?: PlayerMovementStamina,
      swimming?: boolean,
    ) => {
      if (!isValidUuid(uid)) {
        throw new TypeError(
          "Expected first argument to setPlayerMovement to be a valid user ID!",
          { cause: `Bad UUID: '${uid}'` }
        );
      }

      return set((state: PlayerMovementsStoreState) => ({
        player_positions: {
          ...state.player_positions,
          [uid]: {
            uid,
            server_tick,
            server_timestamp,
            world,
            position,
            velocity,
            last_input_sequence: last_input_sequence ?? 0,
            crouching: crouching ?? false,
            sprinting: sprinting ?? false,
            swimming: swimming ?? false,
            stamina: stamina?.stamina,
            max_stamina: stamina?.max_stamina,
            stamina_exhausted: stamina?.stamina_exhausted,
            received_at_ms: Date.now(),
          },
        },
      }));
      },

    clearPlayerMovement: (uid: string) =>
    {
      if (!isValidUuid(uid)) {
        throw new TypeError(
          "Expected first argument to setPlayerMovement to be a valid user ID!",
          { cause: `Bad UUID: '${uid}'` }
        );
      }

      return set((state: PlayerMovementsStoreState) => {
        const { [uid]: _removed, ...remaining } = state.player_positions;
        return { player_positions: remaining };
      });
      },

    clearAllPlayerMovements: () => set({ player_positions: {} }),
  })),
);

export default usePlayerMovementsStore;
