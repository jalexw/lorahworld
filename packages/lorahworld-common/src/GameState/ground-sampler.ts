import type { ILorahworldServerGameState } from "./game-state-schema";
import type { TGroundHeightSampler } from "@/Terrain/TerrainGeometry";
import { createWorldGroundHeightSampler } from "@/Blocks/block-collision";

// Ground height samplers are cached per game-state instance and rebuilt when
// either collision source changes: terrain invalidates by definition count
// (terrain is only ever added, never edited in place), blocks invalidate by
// their monotonic edit revision (a place followed by a break restores the
// count, so counting would serve stale collision data).
const groundSamplerCache = new WeakMap<
  object,
  {
    terrain_count: number;
    blocks_ref: object;
    blocks_revision: number;
    sampler: TGroundHeightSampler;
  }
>();

/**
 * The ground height sampler for a game state's currently loaded terrain and
 * voxel blocks. Shared by everything that needs to stand on (or collide
 * with) the world: player physics, mob locomotion, projectile impacts, and
 * mob spawning. Solid blocks raise the ground to their column top; non-solid
 * blocks (leaves) are ignored.
 */
export function groundSamplerForGameState(
  state: ILorahworldServerGameState,
  chunk_size: number,
): TGroundHeightSampler {
  const terrains = state.terrain.terrains;
  const blocks = state.blocks;
  const terrain_count = Object.keys(terrains).length;
  const cached = groundSamplerCache.get(terrains);
  if (
    cached &&
    cached.terrain_count === terrain_count &&
    cached.blocks_ref === blocks &&
    cached.blocks_revision === blocks.revision
  ) {
    return cached.sampler;
  }
  const sampler = createWorldGroundHeightSampler(
    Object.values(terrains),
    blocks,
    chunk_size,
  );
  groundSamplerCache.set(terrains, {
    terrain_count,
    blocks_ref: blocks,
    blocks_revision: blocks.revision,
    sampler,
  });
  return sampler;
}

export default groundSamplerForGameState;
