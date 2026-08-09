import type { ILorahworldServerGameState } from "./game-state-schema";
import {
  createTerrainHeightSampler,
  type TGroundHeightSampler,
} from "@/Terrain/TerrainGeometry";

// Ground height samplers are cached per terrains-record instance and rebuilt
// whenever new terrain definitions have been generated into it.
const groundSamplerCache = new WeakMap<
  object,
  { terrain_count: number; sampler: TGroundHeightSampler }
>();

/**
 * The ground height sampler for a game state's currently loaded terrain.
 * Shared by everything that needs to stand on (or collide with) the world:
 * player physics, mob locomotion, projectile impacts, and mob spawning.
 */
export function groundSamplerForGameState(
  state: ILorahworldServerGameState,
  chunk_size: number,
): TGroundHeightSampler {
  const terrains = state.terrain.terrains;
  const terrain_count = Object.keys(terrains).length;
  const cached = groundSamplerCache.get(terrains);
  if (cached && cached.terrain_count === terrain_count) {
    return cached.sampler;
  }
  const sampler = createTerrainHeightSampler(
    Object.values(terrains),
    chunk_size,
  );
  groundSamplerCache.set(terrains, { terrain_count, sampler });
  return sampler;
}

export default groundSamplerForGameState;
