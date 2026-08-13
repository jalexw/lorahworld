// block-collision.ts
//
// Integrates voxel blocks into the shared heightfield physics. The physics
// engine (server simulation and client prediction alike) sees the world as a
// ground height per (x, z); solid blocks contribute the top of the highest
// solid block in their lattice column, so a placed block becomes something
// players stand on and collide with everywhere the ground sampler is used —
// player movement, mob locomotion, projectile impacts, spawn heights.
//
// Non-solid block types (leaves) contribute nothing: bodies pass through
// them, which keeps the space beneath tree canopies walkable in a
// heightfield world.

import {
  DEFAULT_GROUND_HEIGHT,
  createTerrainHeightSampler,
  type TGroundHeightSampler,
} from "@/Terrain/TerrainGeometry";
import type { TerrainDefinition } from "@/Terrain";
import { getBlockTypeDefinition } from "./BlockType";
import {
  blockCellMinCorner,
  worldToBlockCellCoordinate,
  type WorldBlockDefinition,
} from "./Block";
import type { IWorldBlockData } from "./WorldBlockData";

type ColumnKey = `${number},${number}`;

/**
 * Height of the top of the tallest solid block in the lattice column
 * containing (x, z), or null where the column holds no solid blocks.
 */
export type TBlockColumnTopSampler = (x: number, z: number) => number | null;

export function createBlockColumnTopSampler(
  blocks: Iterable<WorldBlockDefinition>,
): TBlockColumnTopSampler {
  const column_tops = new Map<ColumnKey, number>();
  for (const block of blocks) {
    if (!getBlockTypeDefinition(block.block_type).solid) {
      continue;
    }
    const [bx, by, bz] = block.position;
    const key: ColumnKey = `${bx},${bz}`;
    // World height of the top face of cell index `by`
    const top = blockCellMinCorner(by + 1);
    const known = column_tops.get(key);
    if (known === undefined || top > known) {
      column_tops.set(key, top);
    }
  }
  return function sampleBlockColumnTop(x: number, z: number): number | null {
    const key: ColumnKey = `${worldToBlockCellCoordinate(x)},${worldToBlockCellCoordinate(z)}`;
    return column_tops.get(key) ?? null;
  };
}

/**
 * Ground height over terrain surfaces AND solid blocks: the highest of the
 * two wins, so a block resting on (or embedded in) a slope raises the ground
 * to its flat top, and terrain that rises through a buried block stays
 * authoritative.
 */
export function createWorldGroundHeightSampler(
  terrains: Iterable<TerrainDefinition>,
  block_data: IWorldBlockData | Iterable<WorldBlockDefinition>,
  bucket_size: number,
): TGroundHeightSampler {
  const sampleTerrain = createTerrainHeightSampler(terrains, bucket_size);
  const blocks: Iterable<WorldBlockDefinition> =
    Symbol.iterator in Object(block_data)
      ? (block_data as Iterable<WorldBlockDefinition>)
      : Object.values((block_data as IWorldBlockData).blocks);
  const sampleBlockTop = createBlockColumnTopSampler(blocks);
  return function sampleWorldGroundHeight(x: number, z: number): number {
    const terrain_height = sampleTerrain(x, z);
    const block_top = sampleBlockTop(x, z);
    if (block_top === null) {
      return terrain_height;
    }
    return Math.max(terrain_height, block_top);
  };
}

export { DEFAULT_GROUND_HEIGHT };
