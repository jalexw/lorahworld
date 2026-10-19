// overhead-terrain-raster.ts
//
// Paints the loaded terrain as seen from straight above into an RGBA buffer
// covering its bounding footprint, north up. Pure and DOM-free — the minimap
// and the full-screen map wrap the buffer in a canvas (OverheadTerrainCanvas).
// Colour rules live in overhead-terrain-shading.ts, per-definition painting
// in overhead-terrain-painters.ts.

import {
  isSurfaceTerrainDefinition,
  type TerrainDefinition,
} from "@lorahworld/common/Terrain";
import { paintCliff } from "./overhead-terrain-painters";
import { blitSurface } from "./overhead-terrain-tiles";
import {
  MAX_OVERHEAD_RASTER_SIDE_PX,
  OVERHEAD_MAP_PIXELS_PER_WORLD_UNIT,
  type OverheadTerrainRaster,
} from "./overhead-terrain-shading";

export {
  MAX_OVERHEAD_RASTER_SIDE_PX,
  OVERHEAD_MAP_BACKGROUND_COLOR,
  OVERHEAD_MAP_PIXELS_PER_WORLD_UNIT,
  heightShade,
  parseHexColor,
  type OverheadTerrainRaster,
} from "./overhead-terrain-shading";

export interface TerrainWorldBounds {
  min_x: number;
  max_x: number;
  min_z: number;
  max_z: number;
}

/** The footprint that encloses every given terrain definition, or null if none. */
export function terrainWorldBounds(
  terrains: readonly TerrainDefinition[],
): TerrainWorldBounds | null {
  if (terrains.length === 0) {
    return null;
  }
  let min_x = Infinity;
  let max_x = -Infinity;
  let min_z = Infinity;
  let max_z = -Infinity;
  for (const terrain of terrains) {
    const [ox, , oz] = terrain.origin;
    min_x = Math.min(min_x, ox);
    max_x = Math.max(max_x, ox + terrain.width);
    min_z = Math.min(min_z, oz);
    max_z = Math.max(max_z, oz + terrain.length);
  }
  return { min_x, max_x, min_z, max_z };
}

/**
 * Rasterize the given terrain from above. The raster covers exactly the
 * terrain's bounding footprint; pixels no surface covers stay transparent.
 * Returns null when there is no terrain to draw.
 */
export function rasterizeOverheadTerrain(
  terrains: readonly TerrainDefinition[],
  requested_pixels_per_world_unit: number = OVERHEAD_MAP_PIXELS_PER_WORLD_UNIT,
): OverheadTerrainRaster | null {
  const bounds = terrainWorldBounds(terrains);
  if (!bounds) {
    return null;
  }
  const extent_x = bounds.max_x - bounds.min_x;
  const extent_z = bounds.max_z - bounds.min_z;
  const longest = Math.max(extent_x, extent_z, 1);
  const pixels_per_world_unit = Math.min(
    requested_pixels_per_world_unit,
    MAX_OVERHEAD_RASTER_SIDE_PX / longest,
  );
  const width = Math.max(1, Math.round(extent_x * pixels_per_world_unit));
  const height = Math.max(1, Math.round(extent_z * pixels_per_world_unit));
  const raster: OverheadTerrainRaster = {
    data: new Uint8ClampedArray(width * height * 4),
    width,
    height,
    origin_x: bounds.min_x,
    origin_z: bounds.min_z,
    pixels_per_world_unit,
  };
  // Each piece's pixels are painted once and kept (overhead-terrain-tiles.ts)
  for (const terrain of terrains) {
    if (isSurfaceTerrainDefinition(terrain)) {
      blitSurface(raster, terrain);
    }
  }
  // Seams go on top of the surfaces they border
  for (const terrain of terrains) {
    if (terrain.geometry_type === "cliff") {
      paintCliff(raster, terrain);
    }
  }
  return raster;
}
