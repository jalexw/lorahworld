"use client";

import { useEffect, useState } from "react";
import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import useTerrainStore from "@/stores/useTerrainStore";
import {
  rasterizeOverheadTerrain,
  type OverheadTerrainRaster,
} from "./overhead-terrain-raster";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { scheduleIdleTask } from "@/lib/scheduleIdleTask";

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
  const raster = measurePerf("map.rasterize", () =>
    rasterizeOverheadTerrain(Object.values(terrain_map)),
  );
  rasterCache.set(terrain_map, raster);
  return raster;
}

/**
 * How long a terrain change may wait for an idle moment before the map is
 * re-rasterized anyway.
 */
const RASTER_IDLE_TIMEOUT_MS = 750 as const satisfies number;

/**
 * The overhead raster of the currently loaded terrain (null before any
 * loads). Rasterizing the whole loaded footprint takes milliseconds, and a
 * chunk border crossing changes the terrain map several times in a burst
 * (evictions, then each streamed payload), so a new map is rasterized at
 * the next idle moment — the previous raster stays up until then, and a
 * burst of changes costs one rebuild instead of one per change.
 */
export default function useOverheadTerrainRaster(): OverheadTerrainRaster | null {
  const terrainMap = useTerrainStore((state) => state.terrain_map);
  const [raster, setRaster] = useState<OverheadTerrainRaster | null>(
    () => rasterCache.get(terrainMap) ?? null,
  );

  useEffect(() => {
    const cached = rasterCache.get(terrainMap);
    if (cached !== undefined) {
      setRaster(cached);
      return;
    }
    // A newer map cancels the pending rebuild of this one.
    return scheduleIdleTask(
      (): void => setRaster(overheadTerrainRasterFor(terrainMap)),
      RASTER_IDLE_TIMEOUT_MS,
    );
  }, [terrainMap]);

  return raster;
}
