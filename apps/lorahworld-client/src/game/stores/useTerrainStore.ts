"use client";

import type { TerrainDefinition } from "@lorahworld/common/world/Terrain";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

export interface TerrainStoreItem extends TerrainDefinition {}

export interface TerrainStoreState {
  terrain_map: Record<string, readonly TerrainDefinition[]>;
}

export interface TerrainStoreActions {
  storeTerrain: (terrain: TerrainDefinition) => void;
}

export interface TerrainStore extends TerrainStoreState, TerrainStoreActions {}

export const useTerrainStore = create<TerrainStore>()(
  subscribeWithSelector((set) => ({
    terrain_map: {},
    storeTerrain: (terrain: TerrainDefinition) => {},
  })),
);

export default useTerrainStore;
