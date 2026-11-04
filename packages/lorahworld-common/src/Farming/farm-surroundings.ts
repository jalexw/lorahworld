// farm-surroundings.ts
//
// What a growing block's boosts look at around it — blocks of some types
// nearby (flowers round a hive), open water nearby (the sea beside a wheat
// field) — and what a hoe looks at under a cell (the terrain surface).
// Pure functions over injected lookups or the plain world records, so the
// server's farming step, the client's bee effect and the tests share them.

import type { BlockType } from "@/Blocks/BlockType";
import {
  blockCellMinCorner,
  blockCellKey,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import type { IWorldTerrainData } from "@/Terrain/TerrainMap";
import {
  isSurfaceTerrainDefinition,
  type SurfaceTerrainDefinition,
  type TerrainDefinition,
  type TerrainType,
} from "@/Terrain/Terrain";
import {
  terrainSurfaceHeightAt,
  terrainSurfaceTypeAt,
} from "@/Terrain/TerrainGeometry";
import { terrainRestingCellY } from "@/Terrain/resting-cell";
import { heightfieldHasOpenWater, heightfieldWaterLevelAt } from "@/Terrain/heightfield";

/** The block type in a cell, or undefined for an empty cell. */
export type TBlockTypeLookup = (x: number, y: number, z: number) => BlockType | undefined;

/** A block type lookup over a cell-keyed block record (the world's, or the client's store). */
export function blockTypeLookupOf(
  blocks: Readonly<Record<string, WorldBlockDefinition>>,
): TBlockTypeLookup {
  return (x, y, z) => blocks[blockCellKey(x, y, z)]?.block_type;
}

/**
 * The cells within reach of `cell` — `radius` out horizontally
 * (Chebyshev), `vertical_radius` up and down, the cell itself excluded —
 * holding a block of one of `block_types`, nearest rows first.
 */
export function findBlocksNearCell(
  blockTypeAt: TBlockTypeLookup,
  cell: BlockCellPosition,
  block_types: ReadonlySet<BlockType>,
  radius: number,
  vertical_radius: number,
): BlockCellPosition[] {
  const [cx, cy, cz] = cell;
  const found: BlockCellPosition[] = [];
  for (let dy = -vertical_radius; dy <= vertical_radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dz = -radius; dz <= radius; dz++) {
        if (dx === 0 && dy === 0 && dz === 0) {
          continue;
        }
        const block_type = blockTypeAt(cx + dx, cy + dy, cz + dz);
        if (block_type !== undefined && block_types.has(block_type)) {
          found.push([cx + dx, cy + dy, cz + dz]);
        }
      }
    }
  }
  return found;
}

/**
 * The blocks that water a crop beside them like open water does: the still
 * water of a trough or a well, and a fountain's basin.
 */
export const WATERING_BLOCK_TYPES: ReadonlySet<BlockType> = new Set<BlockType>(["STILL_WATER", "FOUNTAIN"]);

/** The terrain types that count as open water for a crop. */
export const WATER_TERRAIN_TYPES = ["OCEAN"] as const satisfies readonly TerrainType[];

export function isWaterTerrainType(terrain_type: TerrainType): boolean {
  return (WATER_TERRAIN_TYPES as readonly string[]).includes(terrain_type);
}

/**
 * The walkable terrain surfaces whose footprint comes within `margin`
 * cells of the lattice column (x, z), found through the terrain record's
 * chunk index rather than a scan of the whole world.
 */
export function surfaceTerrainsNearColumn(
  terrain: IWorldTerrainData,
  chunk_size: number,
  x: number,
  z: number,
  margin: number,
): SurfaceTerrainDefinition[] {
  const min_x = blockCellMinCorner(x) - margin;
  const max_x = blockCellMinCorner(x + 1) + margin;
  const min_z = blockCellMinCorner(z) - margin;
  const max_z = blockCellMinCorner(z + 1) + margin;
  const found: SurfaceTerrainDefinition[] = [];
  const seen = new Set<string>();
  for (let chunk_x = Math.floor(min_x / chunk_size); chunk_x <= Math.floor(max_x / chunk_size); chunk_x++) {
    for (let chunk_y = Math.floor(min_z / chunk_size); chunk_y <= Math.floor(max_z / chunk_size); chunk_y++) {
      for (const id of terrain.chunks[`(${chunk_x},${chunk_y})`] ?? []) {
        const definition: TerrainDefinition | undefined = terrain.terrains[id];
        if (!definition || seen.has(id) || !isSurfaceTerrainDefinition(definition)) {
          continue;
        }
        seen.add(id);
        const [ox, , oz] = definition.origin;
        if (
          ox <= max_x &&
          ox + definition.width >= min_x &&
          oz <= max_z &&
          oz + definition.length >= min_z
        ) {
          found.push(definition);
        }
      }
    }
  }
  return found;
}

/**
 * Whether open water on a smooth surface stands over a block column within
 * `radius` cells of (x, z), with its surface between `low` and `high`.
 */
function isHeightfieldWaterNear(
  definition: SurfaceTerrainDefinition,
  x: number,
  z: number,
  radius: number,
  low: number,
  high: number,
): boolean {
  if (
    definition.geometry_type !== "heightfield" ||
    !definition.water ||
    !heightfieldHasOpenWater(definition) ||
    definition.water.level > high ||
    definition.water.level < low
  ) {
    return false;
  }
  for (let dz = -radius; dz <= radius; dz++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (heightfieldWaterLevelAt(definition, x + dx + 0.5, z + dz + 0.5) !== null) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Whether open water (a water terrain surface, or the water standing over
 * smooth ground) lies within `radius` cells of a cell horizontally, no
 * higher than the cell's floor and at most `max_depth` below it.
 */
export function isWaterNearCell(
  terrain: IWorldTerrainData,
  chunk_size: number,
  cell: BlockCellPosition,
  radius: number,
  max_depth: number,
): boolean {
  const floor: number = blockCellMinCorner(cell[1]);
  const low: number = floor - max_depth - 1e-6;
  const high: number = floor + 1e-6;
  return surfaceTerrainsNearColumn(terrain, chunk_size, cell[0], cell[2], radius).some(
    (definition) =>
      (isWaterTerrainType(definition.terrain_type) &&
        definition.geometry_type !== "heightfield" &&
        definition.origin[1] <= high &&
        definition.origin[1] >= low) ||
      isHeightfieldWaterNear(definition, cell[0], cell[2], radius, low, high),
  );
}

/**
 * The ground surface under a point: its terrain type, height, and the
 * lattice cell something set down on its block column rests in (null where
 * the ground is not level enough to take it — see `terrainRestingCellY`).
 */
export interface ITerrainSurfaceSample {
  terrain_type: TerrainType;
  height: number;
  rest_cell_y: number | null;
}

/**
 * The terrain surface under a world point — the highest one covering it,
 * like the ground sampler — or null over no loaded terrain.
 */
export function sampleTerrainSurface(
  definitions: Iterable<TerrainDefinition>,
  x: number,
  z: number,
): ITerrainSurfaceSample | null {
  let best: ITerrainSurfaceSample | null = null;
  for (const definition of definitions) {
    if (!isSurfaceTerrainDefinition(definition)) {
      continue;
    }
    const height = terrainSurfaceHeightAt(definition, x, z);
    if (height !== null && (best === null || height > best.height)) {
      best = {
        terrain_type: terrainSurfaceTypeAt(definition, x, z) ?? definition.terrain_type,
        height,
        rest_cell_y: terrainRestingCellY(definition, Math.floor(x), Math.floor(z)),
      };
    }
  }
  return best;
}
