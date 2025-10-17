"use client";

import type { TerrainDefinition } from "@lorahworld/common/world/Terrain";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

export interface TerrainStoreItem extends TerrainDefinition {}

export interface TerrainStoreState {
  // Terrain ID => Terrain Definition
  terrain_map: Record<string, TerrainDefinition>;
}

export interface TerrainStoreActions {
  saveTerrainDefinition: (terrain: TerrainDefinition) => void;
  saveTerrainDefinitions: (terrain: readonly TerrainDefinition[]) => void;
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
        const newTerrainMap = state.terrain_map;
        for (const terrain of terrains) {
          newTerrainMap[terrain.id] = terrain;
        }

        return {
          ...state,
          terrain_map: newTerrainMap,
        };
      }),
  })),
);

export default useTerrainStore;
