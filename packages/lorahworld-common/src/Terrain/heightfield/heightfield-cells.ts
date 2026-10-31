// heightfield-cells.ts
//
// What each block column of a heightfield tile is like: the material its
// ground shows (its surface — the tile's own, or a neighbouring biome's
// patch, see `heightfield-column-mix.ts` — bare rock on steep slopes, sand
// or gravel along the shore and on the bed of the water), and whether it is
// level enough to plant, till or build something on — and if so, which
// lattice cell that something rests in. The renderer and the server read
// the same rules, so what a player sees is what spawns and grows there.

import type { HeightfieldTerrainDefinition, TerrainType } from "../Terrain";
import {
  heightfieldCellCorners,
  heightfieldGroundHeightAt,
  hasHeightfieldGrid,
} from "./heightfield-grid";
import { heightfieldCellSurface, heightfieldWaterFrozenAt } from "./heightfield-column-mix";

/**
 * A column whose ground rises at most this much from its lowest corner to
 * its highest is level: things can be planted, tilled and raised on it.
 */
export const HEIGHTFIELD_LEVEL_CELL_MAX_RISE = 0.5 as const satisfies number;

/** A column whose ground rises more than this across it shows bare rock. */
export const HEIGHTFIELD_ROCK_CELL_MIN_RISE = 1.1 as const satisfies number;

/**
 * Ground less than this far above the water's surface is shore: sand (or
 * gravel in the cold) rather than the tile's own surface.
 */
export const HEIGHTFIELD_SHORE_BAND = 0.3 as const satisfies number;

/** Surfaces of the cold lands, whose shores and water beds are gravel. */
const COLD_SURFACES: ReadonlySet<TerrainType> = new Set<TerrainType>([
  "SNOW",
  "ICE",
  "GRAVEL",
]);

/** The material of a tile's shores and water bed. */
export function heightfieldShoreTerrainType(surface: TerrainType): TerrainType {
  return COLD_SURFACES.has(surface) ? "GRAVEL" : "SAND";
}

export interface IHeightfieldCellGround {
  /** Lowest corner height of the column. */
  min: number;
  /** Highest corner height of the column. */
  max: number;
}

/** The lowest and highest ground of block column (i, j) of the footprint. */
export function heightfieldCellGround(
  terrain: HeightfieldTerrainDefinition,
  i: number,
  j: number,
): IHeightfieldCellGround {
  const { north_west, north_east, south_west, south_east } = heightfieldCellCorners(terrain, i, j);
  return {
    min: Math.min(north_west, north_east, south_west, south_east),
    max: Math.max(north_west, north_east, south_west, south_east),
  };
}

/** The material the ground of block column (i, j) shows. */
export function heightfieldCellTerrainType(
  terrain: HeightfieldTerrainDefinition,
  i: number,
  j: number,
): TerrainType {
  const { min, max } = heightfieldCellGround(terrain, i, j);
  const surface = heightfieldCellSurface(terrain, i, j);
  if (terrain.water && min < terrain.water.level + HEIGHTFIELD_SHORE_BAND) {
    return heightfieldShoreTerrainType(surface);
  }
  if (max - min > HEIGHTFIELD_ROCK_CELL_MIN_RISE) {
    return "STONE";
  }
  return surface;
}

/** The footprint column (i, j) holding world block column (cell_x, cell_z), or null outside it. */
export function heightfieldLocalCell(
  terrain: HeightfieldTerrainDefinition,
  cell_x: number,
  cell_z: number,
): [i: number, j: number] | null {
  const i = cell_x - terrain.origin[0];
  const j = cell_z - terrain.origin[2];
  if (i < 0 || j < 0 || i >= terrain.width || j >= terrain.length || !hasHeightfieldGrid(terrain)) {
    return null;
  }
  return [i, j];
}

/**
 * The lattice cell y something planted on world block column (cell_x,
 * cell_z) rests in — the cell holding the column's lowest ground, so it
 * stands on the ground everywhere and floats nowhere — or null where the
 * column is outside the tile, too steep to be level, or under water (or
 * ice).
 */
export function heightfieldRestingCellY(
  terrain: HeightfieldTerrainDefinition,
  cell_x: number,
  cell_z: number,
): number | null {
  const local = heightfieldLocalCell(terrain, cell_x, cell_z);
  if (!local) {
    return null;
  }
  const { min, max } = heightfieldCellGround(terrain, local[0], local[1]);
  if (max - min > HEIGHTFIELD_LEVEL_CELL_MAX_RISE + 1e-9) {
    return null;
  }
  if (terrain.water && min < terrain.water.level) {
    return null;
  }
  return Math.floor(min + 1e-6);
}

/**
 * What a body standing at world (x, z) of the tile stands on: ice over
 * frozen water, the bed (or the shore) under open water, otherwise the
 * material of the column's ground. Null outside the footprint.
 */
export function heightfieldSurfaceTerrainTypeAt(
  terrain: HeightfieldTerrainDefinition,
  x: number,
  z: number,
): TerrainType | null {
  const ground = heightfieldGroundHeightAt(terrain, x, z);
  if (ground === null) {
    return null;
  }
  const i = Math.min(Math.floor(x - terrain.origin[0]), terrain.width - 1);
  const j = Math.min(Math.floor(z - terrain.origin[2]), terrain.length - 1);
  if (terrain.water && ground < terrain.water.level) {
    return heightfieldWaterFrozenAt(terrain, x, z)
      ? "ICE"
      : heightfieldShoreTerrainType(heightfieldCellSurface(terrain, i, j));
  }
  return heightfieldCellTerrainType(terrain, i, j);
}
