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
import { terrainSurfaceHeightAt } from "@/Terrain/TerrainGeometry";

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
 * Whether open water (a water terrain surface) lies within `radius` cells
 * of a cell horizontally, no higher than the cell's floor and at most
 * `max_depth` below it.
 */
export function isWaterNearCell(
  terrain: IWorldTerrainData,
  chunk_size: number,
  cell: BlockCellPosition,
  radius: number,
  max_depth: number,
): boolean {
  const floor: number = blockCellMinCorner(cell[1]);
  return surfaceTerrainsNearColumn(terrain, chunk_size, cell[0], cell[2], radius).some(
    (definition) =>
      isWaterTerrainType(definition.terrain_type) &&
      definition.origin[1] <= floor + 1e-6 &&
      definition.origin[1] >= floor - max_depth - 1e-6,
  );
}

/** The ground surface under a point: its terrain type, height and whether it is level. */
export interface ITerrainSurfaceSample {
  terrain_type: TerrainType;
  height: number;
  flat: boolean;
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
        terrain_type: definition.terrain_type,
        height,
        flat: definition.geometry_type === "flat",
      };
    }
  }
  return best;
}
