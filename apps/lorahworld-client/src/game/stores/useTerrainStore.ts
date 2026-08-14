"use client";

import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

export type TerrainStoreItem = TerrainDefinition;

export interface TerrainStoreState {
  // Terrain ID => Terrain Definition
  terrain_map: Record<string, TerrainDefinition>;
}

export interface TerrainStoreActions {
  saveTerrainDefinition: (terrain: TerrainDefinition) => void;
  saveTerrainDefinitions: (terrain: readonly TerrainDefinition[]) => void;
  /**
   * Forget every terrain definition — for leaving a world entirely (e.g. it
   * was deleted and regenerated: the replacement world reuses the same world
   * id, so its chunks would otherwise mix with the stale ones cached here).
   */
  clearTerrain: () => void;
}

export interface TerrainStore extends TerrainStoreState, TerrainStoreActions {}

export const useTerrainStore = create<TerrainStore>()(
  subscribeWithSelector((set) => ({
    terrain_map: {},
    saveTerrainDefinition: (terrain: TerrainDefinition) =>
      set((state: TerrainStoreState) => ({
        ...state,
        terrain_map: {
          ...state.terrain_map,
          [terrain.id]: terrain,
        },
      })),
    saveTerrainDefinitions: (terrains: readonly TerrainDefinition[]) =>
      set((state): TerrainStoreState => {
        // Copy so subscribers (terrain rendering, physics ground sampling)
        // observe the change; in-place mutation would not notify them.
        const newTerrainMap = { ...state.terrain_map };
        for (const terrain of terrains) {
          newTerrainMap[terrain.id] = terrain;
        }

        return {
          ...state,
          terrain_map: newTerrainMap,
        };
      }),
    clearTerrain: () => set({ terrain_map: {} }),
  })),
);

export default useTerrainStore;
