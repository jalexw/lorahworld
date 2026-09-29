// WorldCollision.ts
//
// What a body collides with: the terrain's walkable surface (a heightfield —
// terrain has no overhangs) and the solid voxel blocks, kept as real 3D
// cells rather than folded into the heightfield. Keeping the cells is what
// lets a player walk under a bridge, through a roofed tunnel, or bump their
// head on a ceiling, instead of every solid block turning its whole column
// into a pillar from the ground up.
//
// Player movement (server simulation and client prediction alike) collides
// with this; the heightfield view of the same data (`TGroundHeightSampler`,
// the top of the tallest solid block in a column) is what mobs, projectiles
// and spawn heights still use.

import {
  DEFAULT_GROUND_HEIGHT,
  type TGroundHeightSampler,
} from "@/Terrain/TerrainGeometry";
import {
  blockCellMinCorner,
  worldToBlockCellCoordinate,
} from "@/Blocks/Block";

/**
 * The lattice y indices of the solid blocks in the block column
 * (cell_x, cell_z), ascending, or undefined where the column holds none.
 */
export type TSolidBlockColumnSampler = (
  cell_x: number,
  cell_z: number,
) => readonly number[] | undefined;

export interface IWorldCollision {
  /** Height of the terrain's walkable surface at (x, z), blocks ignored. */
  readonly sampleTerrainHeight: TGroundHeightSampler;
  /** The solid block cells stacked in a lattice column. */
  readonly solidBlockCellsInColumn: TSolidBlockColumnSampler;
}

/**
 * Anything player movement accepts as its world: full collision data, or a
 * bare ground height sampler, which is treated as terrain with no blocks
 * (flat or sloped ground, cliffs as walls — the pre-voxel behaviour).
 */
export type TWorldCollisionSource = IWorldCollision | TGroundHeightSampler;

const NO_SOLID_BLOCKS: TSolidBlockColumnSampler = () => undefined;

/** A world of terrain alone. */
export function terrainOnlyWorldCollision(
  sampleTerrainHeight: TGroundHeightSampler,
): IWorldCollision {
  return { sampleTerrainHeight, solidBlockCellsInColumn: NO_SOLID_BLOCKS };
}

/** Endless flat ground at DEFAULT_GROUND_HEIGHT and nothing else. */
export const FLAT_WORLD_COLLISION: IWorldCollision = terrainOnlyWorldCollision(
  () => DEFAULT_GROUND_HEIGHT,
);

// Wrapping a bare sampler is cheap, but player movement runs every fixed
// step; reuse the wrapper for as long as the sampler lives.
const wrappedSamplers = new WeakMap<TGroundHeightSampler, IWorldCollision>();

export function resolveWorldCollision(
  source: TWorldCollisionSource | null | undefined,
): IWorldCollision {
  if (!source) {
    return FLAT_WORLD_COLLISION;
  }
  if (typeof source !== "function") {
    return source;
  }
  let wrapped = wrappedSamplers.get(source);
  if (!wrapped) {
    wrapped = terrainOnlyWorldCollision(source);
    wrappedSamplers.set(source, wrapped);
  }
  return wrapped;
}

/**
 * The heightfield view of a world's collision: the higher of the terrain
 * and the top of the tallest solid block in the column.
 */
export function createWorldCollisionHeightSampler(
  collision: IWorldCollision,
): TGroundHeightSampler {
  return function sampleWorldGroundHeight(x: number, z: number): number {
    const terrain_height: number = collision.sampleTerrainHeight(x, z);
    const cells = collision.solidBlockCellsInColumn(
      worldToBlockCellCoordinate(x),
      worldToBlockCellCoordinate(z),
    );
    const top_cell: number | undefined = cells?.[cells.length - 1];
    if (top_cell === undefined) {
      return terrain_height;
    }
    return Math.max(terrain_height, blockCellMinCorner(top_cell + 1));
  };
}
