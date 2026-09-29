// block-collision.ts
//
// Integrates voxel blocks into the shared physics, two ways:
//
// - `createWorldCollision`: terrain plus every solid block as a real 3D
//   cell (see `@/physics/collision`). Player movement — server simulation
//   and client prediction alike — collides with this, so players walk under
//   bridges and through tunnels and bump their heads on ceilings.
// - `createWorldGroundHeightSampler`: the heightfield view of the same
//   world, a ground height per (x, z) where solid blocks contribute the top
//   of the highest solid block in their lattice column. Mob locomotion,
//   projectile impacts and spawn heights use this.
//
// Non-solid block types (leaves, decorations, portals) contribute nothing:
// bodies pass through them, which keeps the space beneath tree canopies
// walkable.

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
import {
  createWorldCollisionHeightSampler,
  type IWorldCollision,
  type TSolidBlockColumnSampler,
} from "@/physics/collision/WorldCollision";

type ColumnKey = `${number},${number}`;

function blocksOf(
  block_data: IWorldBlockData | Iterable<WorldBlockDefinition>,
): Iterable<WorldBlockDefinition> {
  return Symbol.iterator in Object(block_data)
    ? (block_data as Iterable<WorldBlockDefinition>)
    : Object.values((block_data as IWorldBlockData).blocks);
}

/**
 * Index the solid blocks by lattice column: each column's cell y indices,
 * ascending.
 */
export function createSolidBlockColumnSampler(
  blocks: Iterable<WorldBlockDefinition>,
): TSolidBlockColumnSampler {
  const columns = new Map<ColumnKey, number[]>();
  for (const block of blocks) {
    if (!getBlockTypeDefinition(block.block_type).solid) {
      continue;
    }
    const [bx, by, bz] = block.position;
    const key: ColumnKey = `${bx},${bz}`;
    const cells = columns.get(key);
    if (cells) {
      cells.push(by);
    } else {
      columns.set(key, [by]);
    }
  }
  for (const cells of columns.values()) {
    cells.sort((a, b) => a - b);
  }
  return function solidBlockCellsInColumn(
    cell_x: number,
    cell_z: number,
  ): readonly number[] | undefined {
    return columns.get(`${cell_x},${cell_z}`);
  };
}

/**
 * Everything a body collides with in a world: the terrain surface and the
 * solid blocks as 3D cells.
 */
export function createWorldCollision(
  terrains: Iterable<TerrainDefinition>,
  block_data: IWorldBlockData | Iterable<WorldBlockDefinition>,
  bucket_size: number,
): IWorldCollision {
  return {
    sampleTerrainHeight: createTerrainHeightSampler(terrains, bucket_size),
    solidBlockCellsInColumn: createSolidBlockColumnSampler(blocksOf(block_data)),
  };
}

/**
 * Height of the top of the tallest solid block in the lattice column
 * containing (x, z), or null where the column holds no solid blocks.
 */
export type TBlockColumnTopSampler = (x: number, z: number) => number | null;

export function createBlockColumnTopSampler(
  blocks: Iterable<WorldBlockDefinition>,
): TBlockColumnTopSampler {
  const solidCellsInColumn = createSolidBlockColumnSampler(blocks);
  return function sampleBlockColumnTop(x: number, z: number): number | null {
    const cells = solidCellsInColumn(
      worldToBlockCellCoordinate(x),
      worldToBlockCellCoordinate(z),
    );
    const top_cell: number | undefined = cells?.[cells.length - 1];
    // World height of the top face of the highest cell
    return top_cell === undefined ? null : blockCellMinCorner(top_cell + 1);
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
  return createWorldCollisionHeightSampler(
    createWorldCollision(terrains, block_data, bucket_size),
  );
}

export { DEFAULT_GROUND_HEIGHT };
