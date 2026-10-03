import type { ILorahworldServerGameState } from "./game-state-schema";
import type { TGroundHeightSampler } from "@/Terrain/TerrainGeometry";
import { createWorldCollision } from "@/Blocks/block-collision";
import {
  createWorldCollisionHeightSampler,
  type IWorldCollision,
} from "@/physics/collision/WorldCollision";
import { countPerfEvent, measurePerfSpan } from "@/Perf";

// A game state's world collision (and the heightfield view of it) is cached
// per game-state instance and rebuilt when either collision source changes:
// terrain invalidates by definition count (terrain is only ever added, never
// edited in place), blocks invalidate by their monotonic edit revision (a
// place followed by a break restores the count, so counting would serve
// stale collision data).
interface ICachedWorldCollision {
  terrain_count: number;
  blocks_ref: object;
  blocks_revision: number;
  collision: IWorldCollision;
  sampler: TGroundHeightSampler;
}

const worldCollisionCache = new WeakMap<object, ICachedWorldCollision>();

function cachedWorldCollision(
  state: ILorahworldServerGameState,
  chunk_size: number,
): ICachedWorldCollision {
  const terrains = state.terrain.terrains;
  const blocks = state.blocks;
  const terrain_count = Object.keys(terrains).length;
  const cached = worldCollisionCache.get(terrains);
  if (
    cached &&
    cached.terrain_count === terrain_count &&
    cached.blocks_ref === blocks &&
    cached.blocks_revision === blocks.revision
  ) {
    return cached;
  }
  // Rebuilt from every terrain definition and block in the world: the cost
  // grows with how much of the world has been explored
  countPerfEvent("collision.rebuilds");
  const collision: IWorldCollision = measurePerfSpan("collision.rebuild", () =>
    createWorldCollision(Object.values(terrains), blocks, chunk_size),
  );
  const entry: ICachedWorldCollision = {
    terrain_count,
    blocks_ref: blocks,
    blocks_revision: blocks.revision,
    collision,
    sampler: createWorldCollisionHeightSampler(collision),
  };
  worldCollisionCache.set(terrains, entry);
  return entry;
}

/**
 * What player bodies collide with in a game state's currently loaded world:
 * its terrain and its solid voxel blocks as 3D cells (see
 * `@/physics/collision`).
 */
export function worldCollisionForGameState(
  state: ILorahworldServerGameState,
  chunk_size: number,
): IWorldCollision {
  return cachedWorldCollision(state, chunk_size).collision;
}

/**
 * The ground height sampler for a game state's currently loaded terrain and
 * voxel blocks — the heightfield view of its world collision. Shared by
 * everything that stands on the world without a body of its own: mob
 * locomotion, projectile impacts, dropped items and spawning. Solid blocks
 * raise the ground to their column top; non-solid blocks (leaves) are
 * ignored.
 */
export function groundSamplerForGameState(
  state: ILorahworldServerGameState,
  chunk_size: number,
): TGroundHeightSampler {
  return cachedWorldCollision(state, chunk_size).sampler;
}

export default groundSamplerForGameState;
