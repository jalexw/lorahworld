"use client";

import { useMemo } from "react";
import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import useTerrainStore from "@/stores/useTerrainStore";
import {
  rasterizeOverheadTerrain,
  type OverheadTerrainRaster,
} from "./overhead-terrain-raster";

/**
 * One raster per terrain map snapshot, shared by the minimap and the
 * full-screen map so opening the map never re-rasterizes what the minimap
 * already painted. The terrain store replaces the map object on every
 * change, so its identity is the cache key.
 */
const rasterCache = new WeakMap<
  Record<string, TerrainDefinition>,
  OverheadTerrainRaster | null
>();

export function overheadTerrainRasterFor(
  terrain_map: Record<string, TerrainDefinition>,
): OverheadTerrainRaster | null {
  const cached = rasterCache.get(terrain_map);
  if (cached !== undefined) {
    return cached;
  }
  const raster = rasterizeOverheadTerrain(Object.values(terrain_map));
  rasterCache.set(terrain_map, raster);
  return raster;
}

/** The overhead raster of the currently loaded terrain (null before any loads). */
export default function useOverheadTerrainRaster(): OverheadTerrainRaster | null {
  const terrainMap = useTerrainStore((state) => state.terrain_map);
  return useMemo(() => overheadTerrainRasterFor(terrainMap), [terrainMap]);
}
