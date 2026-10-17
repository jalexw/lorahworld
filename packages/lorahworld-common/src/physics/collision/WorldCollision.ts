// WorldCollision.ts
//
// What a body collides with: the terrain's walkable surface (a heightfield —
// terrain has no overhangs) and the solid voxel blocks, kept as real 3D
// cells rather than folded into the heightfield. Keeping the cells is what
// lets a player walk under a bridge, through a roofed tunnel, or bump their
// head on a ceiling, instead of every solid block turning its whole column
// into a pillar from the ground up. Nearly every solid block fills its cell;
// a few fill only part of it (a stair: a half-height tread before a
// full-height step), and their cells carry the solid parts as boxes.
//
// Player movement (server simulation and client prediction alike) collides
// with this; the heightfield view of the same data (`TGroundHeightSampler`,
// the top of the tallest solid block over a point) is what mobs, projectiles
// and spawn heights still use.

import {
  DEFAULT_GROUND_HEIGHT,
  type TGroundHeightSampler,
  type TWaterLevelSampler,
} from "@/Terrain/TerrainGeometry";
import {
  BLOCK_SIZE,
  blockCellMinCorner,
  worldToBlockCellCoordinate,
} from "@/Blocks/Block";
import { cellTopAtPoint } from "./cell-boxes";

/**
 * The spacing of the lines every solid face stands on: half a block. A
 * whole block's faces lie on the lattice, a stair's riser halfway across
 * its cell — and the sweep (`sweep-body.ts`) tests the body at each of
 * these lines it crosses.
 */
export const BLOCK_COLLISION_GRID: number = BLOCK_SIZE / 2;

/**
 * A part of a block cell that is solid, as fractions of the cell (0 to 1 on
 * each axis), every face on a multiple of `BLOCK_COLLISION_GRID`.
 */
export interface ICellBox {
  readonly min_x: number;
  readonly min_y: number;
  readonly min_z: number;
  readonly max_x: number;
  readonly max_y: number;
  readonly max_z: number;
}

/** A solid block's cell in its lattice column. */
export interface ISolidBlockCell {
  /** The cell's lattice y index. */
  readonly y: number;
  /**
   * The solid parts of the cell — a stair's tread and its step — or null
   * when the block fills the whole cell, as nearly every solid block does.
   */
  readonly boxes: readonly ICellBox[] | null;
}

/**
 * The solid block cells in the block column (cell_x, cell_z), ascending by
 * y, or undefined where the column holds none.
 */
export type TSolidBlockColumnSampler = (
  cell_x: number,
  cell_z: number,
) => readonly ISolidBlockCell[] | undefined;

export interface IWorldCollision {
  /** Height of the terrain's walkable surface at (x, z), blocks ignored. */
  readonly sampleTerrainHeight: TGroundHeightSampler;
  /** The solid block cells stacked in a lattice column, and their shapes. */
  readonly solidBlockCellsInColumn: TSolidBlockColumnSampler;
  /**
   * The surface of the open water over (x, z), if any — what bodies wade
   * through and sink in (see `physics/water/`). Omitted: a dry world.
   */
  readonly sampleWaterLevel?: TWaterLevelSampler;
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
 * and the top of the tallest solid block in the column at (x, z) — exactly
 * there, so a stair is half a block high over its tread and a whole block
 * over its step.
 */
export function createWorldCollisionHeightSampler(
  collision: IWorldCollision,
): TGroundHeightSampler {
  return function sampleWorldGroundHeight(x: number, z: number): number {
    const terrain_height: number = collision.sampleTerrainHeight(x, z);
    const cell_x: number = worldToBlockCellCoordinate(x);
    const cell_z: number = worldToBlockCellCoordinate(z);
    const cells = collision.solidBlockCellsInColumn(cell_x, cell_z);
    if (!cells) {
      return terrain_height;
    }
    const fx: number = (x - blockCellMinCorner(cell_x)) / BLOCK_SIZE;
    const fz: number = (z - blockCellMinCorner(cell_z)) / BLOCK_SIZE;
    for (let i = cells.length - 1; i >= 0; i--) {
      const top: number | null = cellTopAtPoint(cells[i]!, fx, fz);
      if (top !== null) {
        return Math.max(terrain_height, top);
      }
    }
    return terrain_height;
  };
}
