// overhead-terrain-painters.ts
//
// Paints one terrain definition into an overhead raster: flat tiles and
// ramps as height-shaded swatches, smooth heightfield tiles pixel by pixel
// (each column's own material, shaded by its height, and the water over the
// hollows shaded from shallow to deep), cliffs as one-pixel dark seams
// along the tile borders they seal.

import type {
  CliffTerrainDefinition,
  SurfaceTerrainDefinition,
} from "@lorahworld/common/Terrain";
import {
  terrainSurfaceHeightAt,
  terrainSurfaceTypeAt,
  terrainWaterLevelAt,
} from "@lorahworld/common/TerrainGeometry";
import { TERRAIN_TYPE_COLORS } from "@/game/world/terrain/terrain-colors";
import {
  CLIFF_SEAM_SHADE,
  OVERHEAD_MAP_BACKGROUND_COLOR,
  heightShade,
  parseHexColor,
  type OverheadTerrainRaster,
} from "./overhead-terrain-shading";

/** The map's water: the shallows, and the colour it deepens to. */
export const MAP_SHALLOW_WATER_COLOR: string = TERRAIN_TYPE_COLORS.OCEAN;
export const MAP_DEEP_WATER_COLOR = "#1F4E8C";
/** How deep the map's water is drawn at its deepest colour. */
const MAP_DEEP_WATER_DEPTH = 4;

const SHALLOW_WATER_RGB = parseHexColor(MAP_SHALLOW_WATER_COLOR);
const DEEP_WATER_RGB = parseHexColor(MAP_DEEP_WATER_COLOR);

/** One pixel of a smooth tile: open water by its depth, else its column's material by height. */
function heightfieldPixel(
  terrain: SurfaceTerrainDefinition,
  x: number,
  z: number,
): [number, number, number] {
  const ground: number = terrainSurfaceHeightAt(terrain, x, z) ?? 0;
  const water: number | null = terrainWaterLevelAt(terrain, x, z);
  if (water !== null) {
    const t = Math.min(Math.max((water - ground) / MAP_DEEP_WATER_DEPTH, 0), 1);
    return [
      SHALLOW_WATER_RGB[0] + (DEEP_WATER_RGB[0] - SHALLOW_WATER_RGB[0]) * t,
      SHALLOW_WATER_RGB[1] + (DEEP_WATER_RGB[1] - SHALLOW_WATER_RGB[1]) * t,
      SHALLOW_WATER_RGB[2] + (DEEP_WATER_RGB[2] - SHALLOW_WATER_RGB[2]) * t,
    ];
  }
  const type = terrainSurfaceTypeAt(terrain, x, z) ?? terrain.terrain_type;
  const [r, g, b] = parseHexColor(TERRAIN_TYPE_COLORS[type]);
  const shade: number = heightShade(ground);
  return [r * shade, g * shade, b * shade];
}

export function paintSurface(
  raster: OverheadTerrainRaster,
  terrain: SurfaceTerrainDefinition,
): void {
  const { data, width, height, origin_x, origin_z, pixels_per_world_unit } =
    raster;
  const [ox, , oz] = terrain.origin;
  const [r, g, b] = parseHexColor(TERRAIN_TYPE_COLORS[terrain.terrain_type]);
  const px0 = Math.max(0, Math.round((ox - origin_x) * pixels_per_world_unit));
  const px1 = Math.min(
    width,
    Math.round((ox + terrain.width - origin_x) * pixels_per_world_unit),
  );
  const py0 = Math.max(0, Math.round((oz - origin_z) * pixels_per_world_unit));
  const py1 = Math.min(
    height,
    Math.round((oz + terrain.length - origin_z) * pixels_per_world_unit),
  );
  const flat = terrain.geometry_type === "flat";
  const smooth = terrain.geometry_type === "heightfield";
  const flatShade = heightShade(terrain.origin[1]);
  for (let py = py0; py < py1; py++) {
    // Sample ramps at the pixel centre, kept inside the footprint so the
    // height lookup never misses on the border rows
    const wz = Math.min(
      oz + terrain.length,
      Math.max(oz, origin_z + (py + 0.5) / pixels_per_world_unit),
    );
    for (let px = px0; px < px1; px++) {
      const i = (py * width + px) * 4;
      if (smooth) {
        const wx = Math.min(
          ox + terrain.width,
          Math.max(ox, origin_x + (px + 0.5) / pixels_per_world_unit),
        );
        const [pr, pg, pb] = heightfieldPixel(terrain, wx, wz);
        data[i] = Math.min(255, pr);
        data[i + 1] = Math.min(255, pg);
        data[i + 2] = Math.min(255, pb);
        data[i + 3] = 255;
        continue;
      }
      let shade = flatShade;
      if (!flat) {
        const wx = Math.min(
          ox + terrain.width,
          Math.max(ox, origin_x + (px + 0.5) / pixels_per_world_unit),
        );
        shade = heightShade(terrainSurfaceHeightAt(terrain, wx, wz) ?? 0);
      }
      data[i] = Math.min(255, r * shade);
      data[i + 1] = Math.min(255, g * shade);
      data[i + 2] = Math.min(255, b * shade);
      data[i + 3] = 255;
    }
  }
}

function darkenPixel(
  raster: OverheadTerrainRaster,
  px: number,
  py: number,
): void {
  if (px < 0 || py < 0 || px >= raster.width || py >= raster.height) {
    return;
  }
  const i = (py * raster.width + px) * 4;
  const { data } = raster;
  if (data[i + 3] === 0) {
    // Nothing painted underneath: a plain dark seam
    const [r, g, b] = parseHexColor(OVERHEAD_MAP_BACKGROUND_COLOR);
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = 255;
    return;
  }
  data[i] = (data[i] ?? 0) * CLIFF_SEAM_SHADE;
  data[i + 1] = (data[i + 1] ?? 0) * CLIFF_SEAM_SHADE;
  data[i + 2] = (data[i + 2] ?? 0) * CLIFF_SEAM_SHADE;
}

/** A cliff is a zero-area segment along a tile border: one pixel-wide seam. */
export function paintCliff(
  raster: OverheadTerrainRaster,
  cliff: CliffTerrainDefinition,
): void {
  const { origin_x, origin_z, pixels_per_world_unit } = raster;
  const [ox, , oz] = cliff.origin;
  if (cliff.length === 0) {
    const py = Math.min(
      raster.height - 1,
      Math.round((oz - origin_z) * pixels_per_world_unit),
    );
    const px0 = Math.round((ox - origin_x) * pixels_per_world_unit);
    const px1 = Math.round(
      (ox + cliff.width - origin_x) * pixels_per_world_unit,
    );
    for (let px = px0; px < px1; px++) {
      darkenPixel(raster, px, py);
    }
    return;
  }
  const px = Math.min(
    raster.width - 1,
    Math.round((ox - origin_x) * pixels_per_world_unit),
  );
  const py0 = Math.round((oz - origin_z) * pixels_per_world_unit);
  const py1 = Math.round((oz + cliff.length - origin_z) * pixels_per_world_unit);
  for (let py = py0; py < py1; py++) {
    darkenPixel(raster, px, py);
  }
}
