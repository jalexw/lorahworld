"use client";

import { create } from "zustand";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import isValidUuid from "@/lib/isValidUuid";

export interface PlayerSpawnDetails {
  spawn_location: [number, number, number];
  spawn_time: number;
  world: WorldId
}

export function compareSpawnDetails(
  p1: PlayerSpawnDetails,
  p2: PlayerSpawnDetails,
): boolean {
  if (p1.world !== p2.world) {
    return false;
  }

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
    uid: string,
    world: WorldId,
    spawn_location: [number, number, number],
    spawn_time: number,
  ) => void;
  /**
   * Forget every player's spawn — for leaving a world entirely (the old
   * world's spawn would otherwise name it as the controlled player's world).
   */
  clearSpawnDetails: () => void;
}

export const usePlayerSpawnDetailsStore =
  create<PlayerSpawnLocationsStoreState>((set, get) => ({
    player_spawn_details: {},

    setSpawnDetails: (
      uid: string,
      world: WorldId,
      spawn_location: [number, number, number],
      spawn_time: number,
    ) => {
      if (!isValidUuid(uid)) {
        throw new TypeError(
          "Expected first argument to setSpawnDetails to be a valid user ID!",
          { cause: `Bad UUID: '${uid}'` }
        );
      }
      if (typeof world !== 'string') {
        throw new TypeError("Expected 'world' to be a string!");
      }

      return set((state) => ({
        player_spawn_details: {
          ...state.player_spawn_details,
          [uid]: {
            world,
            spawn_location,
            spawn_time,
          },
        },
      }))
    },

    clearSpawnDetails: () => set({ player_spawn_details: {} }),
  }));

export default usePlayerSpawnDetailsStore;
