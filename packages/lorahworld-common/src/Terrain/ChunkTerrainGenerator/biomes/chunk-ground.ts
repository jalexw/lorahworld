// chunk-ground.ts
//
// The ground of a biome chunk as the planners of what stands on it see it.
// The planners (trees, boulders, ground decorations, structures) roll the
// same hashes whatever the ground is like; the ground only says where
// something may stand and which lattice cell it rests in. Two grounds
// exist: biome_v1's terraces (one flat tile or ramp per chunk — things
// stand on flat chunks only, all at the chunk's level) and biome_v2's
// smooth heightfield (see `smooth/`), where every block column has its own
// height.

import { blockCellIndexAtSurface } from "@/Blocks/Block";
import { TERRAIN_HEIGHT_STEP } from "@/Terrain/TerrainGeometry";
import type { ICastleSiteChunk } from "@/Structures";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import { chunkBiome } from "./climate";
import { biomeChunkHeightLevel } from "./noise-fields";
import { BIOME_DEFINITIONS } from "./biome-registry";
import type { BiomeId } from "./biome-registry";
import { describeBiomeChunkSurface } from "./surface";
import { chunkDistanceFromSpawn } from "./spawn-distance";

/** One chunk's ground, for planting what stands on it. */
export interface IBiomeChunkGround {
  /** The chunk's biome: what grows on it. */
  readonly biome: BiomeId;
  /**
   * The lattice cell y something planted on world block column (x, z) of
   * the chunk rests in, or null where nothing may stand there (a ramp, the
   * water, a slope too steep).
   */
  restingCellY(x: number, z: number): number | null;
  /**
   * Whether the lattice cell (x, y, z) of the chunk lies wholly beneath
   * its ground — a canopy brushing a hillside — so a block there would
   * never be seen. Omitted: nothing is ever buried (level terraces).
   */
  isCellBuried?(x: number, y: number, z: number): boolean;
}

/** The ground of any chunk of a world (pure in the seed and chunk). */
export type TBiomeChunkGround = (
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
) => IBiomeChunkGround;

/**
 * The ground as the structure planner sees it — before any structure has
 * levelled it: whether a fixed structure (a camp, a totem) may be raised
 * on a chunk at all, the cell its anchor stands in, and how a castle sees
 * each chunk it might cover.
 */
export interface IBiomeStructureGround {
  biome(seed: number, chunk_x: number, chunk_y: number, chunk_size: number): BiomeId;
  holdsFixedStructure(seed: number, chunk_x: number, chunk_y: number, chunk_size: number): boolean;
  fixedStructureCellY(
    seed: number,
    chunk_x: number,
    chunk_y: number,
    chunk_size: number,
    anchor_x: number,
    anchor_z: number,
  ): number;
  castleSiteChunk(
    seed: number,
    chunk_x: number,
    chunk_y: number,
    chunk_size: number,
    spawn_exclusion_chunk_radius: number,
  ): ICastleSiteChunk;
  /**
   * How many levels a village's ground may rise from its lowest to its
   * highest (seen as a castle sees it) and still be levelled flat under it:
   * 0 where the ground cannot be levelled (biome_v1's terraces — a village
   * there stands only on flat chunks all at one level).
   */
  readonly village_max_rise: number;
  /** The cell y the spawn town's ground rests in (the spawn plaza's level). */
  spawnTownFloorY(seed: number, chunk_size: number): number;
}

/**
 * biome_v1's ground: things stand only on a flat chunk, every one of them
 * in the cell resting on the chunk's level.
 */
export const terracedBiomeChunkGround: TBiomeChunkGround = (seed, chunk_x, chunk_y, chunk_size) => {
  const biome: BiomeId = chunkBiome(seed, chunk_x, chunk_y);
  if (describeBiomeChunkSurface(seed, chunk_x, chunk_y, chunk_size).geometry_type !== "flat") {
    return { biome, restingCellY: () => null }; // nothing stands anywhere on it
  }
  const cell_y = blockCellIndexAtSurface(
    biomeChunkHeightLevel(seed, chunk_x, chunk_y) * TERRAIN_HEIGHT_STEP,
  );
  return { biome, restingCellY: () => cell_y };
};

/**
 * biome_v1's ground for structures: a fixed structure stands on a flat
 * chunk at its level; a castle sees each chunk's surface from its low edge
 * to its high one.
 */
export const terracedBiomeStructureGround: IBiomeStructureGround = {
  biome: (seed, chunk_x, chunk_y) => chunkBiome(seed, chunk_x, chunk_y),
  holdsFixedStructure: (seed, chunk_x, chunk_y, chunk_size) =>
    describeBiomeChunkSurface(seed, chunk_x, chunk_y, chunk_size).geometry_type === "flat",
  fixedStructureCellY: (seed, chunk_x, chunk_y) =>
    blockCellIndexAtSurface(biomeChunkHeightLevel(seed, chunk_x, chunk_y) * TERRAIN_HEIGHT_STEP),
  castleSiteChunk(seed, chunk_x, chunk_y, chunk_size, spawn_exclusion_chunk_radius) {
    const surface = describeBiomeChunkSurface(seed, chunk_x, chunk_y, chunk_size);
    const base: number = surface.origin[1];
    const top: number = base + ("rise" in surface ? surface.rise : 0);
    return {
      buildable:
        !BIOME_DEFINITIONS[chunkBiome(seed, chunk_x, chunk_y)].is_water &&
        !isSpawnPlazaChunk(chunk_x, chunk_y) &&
        chunkDistanceFromSpawn(chunk_x, chunk_y) >= spawn_exclusion_chunk_radius,
      base_cell_y: blockCellIndexAtSurface(base),
      top_cell_y: blockCellIndexAtSurface(top),
    };
  },
  village_max_rise: 0,
  // The plaza is always level 0 here (see `biomeChunkHeightLevel`)
  spawnTownFloorY: () => 0,
};
