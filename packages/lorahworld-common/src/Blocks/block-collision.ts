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
//   of the highest solid block over the point (a stair: its tread or its
//   step). Mob locomotion, projectile impacts and spawn heights use this.
//
// A solid block collides as the part of its cell its shape fills
// (`block-collision-shapes.ts`).
//
// Non-solid block types (leaves, decorations, portals) contribute nothing:
// bodies pass through them, which keeps the space beneath tree canopies
// walkable.

import {
  DEFAULT_GROUND_HEIGHT,
  TerrainHeightIndex,
  type TGroundHeightSampler,
} from "@/Terrain/TerrainGeometry";
import type { TerrainDefinition } from "@/Terrain";
import {
  blockCellMinCorner,
  worldToBlockCellCoordinate,
  type WorldBlockDefinition,
} from "./Block";
import type { IWorldBlockData } from "./WorldBlockData";
import {
  createWorldCollisionHeightSampler,
  type ISolidBlockCell,
  type IWorldCollision,
  type TSolidBlockColumnSampler,
} from "@/physics/collision/WorldCollision";
import { solidBlockCell } from "./block-collision-shapes";

type ColumnKey = `${number},${number}`;

function blocksOf(
  block_data: IWorldBlockData | Iterable<WorldBlockDefinition>,
): Iterable<WorldBlockDefinition> {
  return Symbol.iterator in Object(block_data)
    ? (block_data as Iterable<WorldBlockDefinition>)
    : Object.values((block_data as IWorldBlockData).blocks);
}

/**
 * Index the solid blocks by lattice column: each column's cells, ascending,
 * with the parts of them their shapes fill.
 */
export function createSolidBlockColumnSampler(
  blocks: Iterable<WorldBlockDefinition>,
): TSolidBlockColumnSampler {
  const columns = new Map<ColumnKey, ISolidBlockCell[]>();
  for (const block of blocks) {
    const cell: ISolidBlockCell | null = solidBlockCell(block);
    if (!cell) {
      continue;
    }
    const [bx, , bz] = block.position;
    const key: ColumnKey = `${bx},${bz}`;
    const cells = columns.get(key);
    if (cells) {
      cells.push(cell);
    } else {
      columns.set(key, [cell]);
    }
  }
  for (const cells of columns.values()) {
    cells.sort((a, b) => a.y - b.y);
  }
  return function solidBlockCellsInColumn(
    cell_x: number,
    cell_z: number,
  ): readonly ISolidBlockCell[] | undefined {
    return columns.get(`${cell_x},${cell_z}`);
  };
}

/**
 * Everything a body collides with in a world: the terrain surface, the
 * solid blocks as 3D cells, and the open water bodies wade through.
 */
export function createWorldCollision(
  terrains: Iterable<TerrainDefinition>,
  block_data: IWorldBlockData | Iterable<WorldBlockDefinition>,
  bucket_size: number,
): IWorldCollision {
  const terrain = new TerrainHeightIndex(bucket_size);
  for (const definition of terrains) {
    terrain.add(definition);
  }
  return {
    sampleTerrainHeight: terrain.sample,
    solidBlockCellsInColumn: createSolidBlockColumnSampler(blocksOf(block_data)),
    sampleWaterLevel: terrain.sampleWater,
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
    const top_cell: ISolidBlockCell | undefined = cells?.[cells.length - 1];
    // World height of the top of the highest cell
    return top_cell === undefined ? null : blockCellMinCorner(top_cell.y + 1);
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
