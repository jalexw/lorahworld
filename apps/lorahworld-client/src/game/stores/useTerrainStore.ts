"use client";

import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { terrainFootprintTouchesChunkSquare } from "@/lib/ChunkStreaming";

export type TerrainStoreItem = TerrainDefinition;

export interface TerrainStoreState {
  // Terrain ID => Terrain Definition
  terrain_map: Record<string, TerrainDefinition>;
  /**
   * Chunk id ("(x,y)") => loaded. Chunks whose payload has been applied;
   * re-streamed payloads for these are skipped (their blocks stay current
   * through the live blockPlaced/blockBroken events). Eviction un-marks a
   * chunk so re-approaching it accepts the fresh payload again.
   */
  loaded_chunks: Record<string, true>;
}

export interface TerrainStoreActions {
  saveTerrainDefinition: (terrain: TerrainDefinition) => void;
  saveTerrainDefinitions: (terrain: readonly TerrainDefinition[]) => void;
  /** Record chunk coordinate pairs whose payload has been applied. */
  markChunksLoaded: (chunk_ids: readonly string[]) => void;
  /**
   * Forget terrain in chunks beyond a keep radius (Chebyshev) around a
   * center chunk, and un-mark those chunks as loaded. Definitions whose
   * footprint still touches a kept chunk survive (border cliffs belong to
   * two chunks at once).
   */
  evictTerrainOutsideChunkRadius: (
    center_chunk_x: number,
    center_chunk_y: number,
    keep_radius_chunks: number,
    chunk_size: number,
  ) => void;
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
    loaded_chunks: {},
    saveTerrainDefinition: (terrain: TerrainDefinition) =>
      set((state) => ({
        terrain_map: {
          ...state.terrain_map,
          [terrain.id]: terrain,
        },
      })),
    saveTerrainDefinitions: (terrains: readonly TerrainDefinition[]) =>
      set((state): Partial<TerrainStoreState> => {
        // Nothing new: keep the map's identity so subscribers (terrain
        // rendering, physics ground sampling) do not rebuild for nothing.
        if (terrains.length === 0) {
          return state;
        }
        // Copy so subscribers observe the change; in-place mutation would
        // not notify them.
        const newTerrainMap = { ...state.terrain_map };
        for (const terrain of terrains) {
          newTerrainMap[terrain.id] = terrain;
        }
        return { terrain_map: newTerrainMap };
      }),
    markChunksLoaded: (chunk_ids: readonly string[]) =>
      set((state): Partial<TerrainStoreState> => {
        if (chunk_ids.length === 0) {
          return state;
        }
        const newLoaded = { ...state.loaded_chunks };
        for (const chunk_id of chunk_ids) {
          newLoaded[chunk_id] = true;
        }
        return { loaded_chunks: newLoaded };
      }),
    evictTerrainOutsideChunkRadius: (
      center_chunk_x: number,
      center_chunk_y: number,
      keep_radius_chunks: number,
      chunk_size: number,
    ) =>
      set((state): Partial<TerrainStoreState> => {
        let changed = false;
        const newTerrainMap: Record<string, TerrainDefinition> = {};
        for (const [id, terrain] of Object.entries(state.terrain_map)) {
          if (
            terrainFootprintTouchesChunkSquare(
              terrain,
              center_chunk_x,
              center_chunk_y,
              keep_radius_chunks,
              chunk_size,
            )
          ) {
            newTerrainMap[id] = terrain;
          } else {
            changed = true;
          }
        }
        const newLoaded: Record<string, true> = {};
        for (const chunk_id of Object.keys(state.loaded_chunks)) {
          // Chunk ids are "(x,y)"
          const [x, y] = chunk_id.slice(1, -1).split(",").map(Number);
          if (
            typeof x === "number" &&
            typeof y === "number" &&
            Math.max(
              Math.abs(x - center_chunk_x),
              Math.abs(y - center_chunk_y),
            ) <= keep_radius_chunks
          ) {
            newLoaded[chunk_id] = true;
          } else {
            changed = true;
          }
        }
        if (!changed) {
          return state;
        }
        return { terrain_map: newTerrainMap, loaded_chunks: newLoaded };
      }),
    clearTerrain: () => set({ terrain_map: {}, loaded_chunks: {} }),
  })),
);

export default useTerrainStore;
