"use client";

import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import {
  chunkSquareBounds,
  terrainFootprintTouchesChunkBounds,
  type IChunkBounds,
} from "@/lib/ChunkStreaming";

export type TerrainStoreItem = TerrainDefinition;

/**
 * Whether the chunk a piece's origin lies in is within the bounds — with
 * bounds made of whole renderer regions, whether its region is (a piece
 * belongs to the region its origin lies in).
 */
function originChunkWithin(
  terrain: TerrainDefinition,
  bounds: IChunkBounds,
  chunk_size: number,
): boolean {
  const x: number = Math.floor(terrain.origin[0] / chunk_size);
  const y: number = Math.floor(terrain.origin[2] / chunk_size);
  return x >= bounds.min_x && x <= bounds.max_x && y >= bounds.min_y && y <= bounds.max_y;
}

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
  /**
   * Swap held pieces for their edited selves (a mapEdited event's terrain:
   * the same ids, new heights); a piece not held is skipped — its chunk
   * brings the edit with it when it streams in. Returns the ids replaced.
   */
  replaceTerrainDefinitions: (terrain: readonly TerrainDefinition[]) => string[];
  /** Record chunk coordinate pairs whose payload has been applied. */
  markChunksLoaded: (chunk_ids: readonly string[]) => void;
  /**
   * Forget terrain in chunks beyond a keep radius (Chebyshev) around a
   * center chunk, and un-mark those chunks as loaded. Definitions whose
   * footprint still touches a kept chunk survive (border cliffs belong to
   * two chunks at once). With `piece_region_chunks`, a definition is kept
   * while its region — the square of that many chunks a side its origin
   * lies in, the terrain renderer's — touches the keep square, so regions
   * are dropped whole instead of re-merged a column at a time; their
   * chunks are still un-marked (their blocks are evicted with them).
   */
  evictTerrainOutsideChunkRadius: (
    center_chunk_x: number,
    center_chunk_y: number,
    keep_radius_chunks: number,
    chunk_size: number,
    piece_region_chunks?: number,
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
  subscribeWithSelector((set, get) => ({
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
    replaceTerrainDefinitions: (terrains: readonly TerrainDefinition[]): string[] => {
      const held = terrains.filter((terrain) => terrain.id in get().terrain_map);
      if (held.length > 0) {
        set((state) => {
          const newTerrainMap = { ...state.terrain_map };
          for (const terrain of held) {
            newTerrainMap[terrain.id] = terrain;
          }
          return { terrain_map: newTerrainMap };
        });
      }
      return held.map((terrain) => terrain.id);
    },
    markChunksLoaded: (chunk_ids: readonly string[]) =>
      set((state): Partial<TerrainStoreState> => {
        // A re-streamed payload (the server's push past a larger render
        // distance holds only chunks already queried) marks nothing new
        if (chunk_ids.every((chunk_id) => state.loaded_chunks[chunk_id])) {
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
      piece_region_chunks: number = 1,
    ) =>
      set((state): Partial<TerrainStoreState> => {
        let changed = false;
        const keep = chunkSquareBounds(
          center_chunk_x,
          center_chunk_y,
          keep_radius_chunks,
          piece_region_chunks,
        );
        const kept =
          piece_region_chunks > 1
            ? (terrain: TerrainDefinition): boolean =>
                originChunkWithin(terrain, keep, chunk_size)
            : (terrain: TerrainDefinition): boolean =>
                terrainFootprintTouchesChunkBounds(terrain, keep, chunk_size);
        const newTerrainMap: Record<string, TerrainDefinition> = {};
        for (const [id, terrain] of Object.entries(state.terrain_map)) {
          if (kept(terrain)) {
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
