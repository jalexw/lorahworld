import type { ILorahworldServerGameState } from "./game-state-schema";
import { TerrainHeightIndex, type TGroundHeightSampler } from "@/Terrain/TerrainGeometry";
import {
  getTerrainGenerationJournal,
  type ITerrainJournalEntry,
} from "@/Terrain/terrain-generation-journal";
import type { IWorldBlockData } from "@/Blocks/WorldBlockData";
import { SolidBlockColumnIndex } from "@/Blocks/solid-block-column-index";
import { blockChunksChangedSince } from "@/Blocks/block-chunk-revisions";
import {
  createWorldCollisionHeightSampler,
  type IWorldCollision,
} from "@/physics/collision/WorldCollision";
import { countPerfEvent, measurePerfSpan } from "@/Perf";

// A game state's world collision (and the heightfield view of it) is cached
// per terrain record and kept up to date incrementally rather than rebuilt:
// chunks TerrainMap generated since the last look (its generation journal)
// have their terrain pieces added — and tiles the map editor replaced, the
// old ones dropped for the new —, and chunks whose blocks changed since
// the last look (their block chunk revisions) have their columns re-read.
// Rebuilding from every terrain piece and block in the world on each change
// cost 25-35 ms per chunk generated in a long-lived world — and merely
// counting the terrain record's keys to notice a change, on every call,
// grew with the world too. A different block record (a fresh state) still
// builds from scratch.
interface ICachedWorldCollision {
  blocks_ref: IWorldBlockData;
  blocks_revision: number;
  /** Entries of the terrain generation journal already indexed. */
  terrain_generations: number;
  terrain: TerrainHeightIndex;
  blockColumns: SolidBlockColumnIndex;
  collision: IWorldCollision;
  sampler: TGroundHeightSampler;
}

const worldCollisionCache = new WeakMap<object, ICachedWorldCollision>();

function buildWorldCollision(
  state: ILorahworldServerGameState,
  chunk_size: number,
): ICachedWorldCollision {
  countPerfEvent("collision.rebuilds");
  return measurePerfSpan("collision.rebuild", (): ICachedWorldCollision => {
    const terrain = new TerrainHeightIndex(chunk_size);
    for (const definition of Object.values(state.terrain.terrains)) {
      terrain.add(definition);
    }
    const blockColumns = SolidBlockColumnIndex.fromWorldBlocks(state.blocks);
    const collision: IWorldCollision = {
      sampleTerrainHeight: terrain.sample,
      solidBlockCellsInColumn: blockColumns.cellsInColumn,
      sampleWaterLevel: terrain.sampleWater,
    };
    return {
      blocks_ref: state.blocks,
      blocks_revision: state.blocks.revision,
      terrain_generations: getTerrainGenerationJournal(state.terrain.terrains).length,
      terrain,
      blockColumns,
      collision,
      sampler: createWorldCollisionHeightSampler(collision),
    };
  });
}

/** Bring a cached collision up to date with what changed since it was last read. */
function updateWorldCollision(
  entry: ICachedWorldCollision,
  state: ILorahworldServerGameState,
): void {
  const journal: readonly ITerrainJournalEntry[] = getTerrainGenerationJournal(state.terrain.terrains);
  if (journal.length > entry.terrain_generations) {
    measurePerfSpan("collision.addTerrain", (): void => {
      for (const { removed, added } of journal.slice(entry.terrain_generations)) {
        for (const definition of removed) {
          entry.terrain.remove(definition);
        }
        for (const definition of added) {
          entry.terrain.add(definition);
        }
      }
    });
    entry.terrain_generations = journal.length;
  }
  const blocks: IWorldBlockData = state.blocks;
  if (blocks.revision !== entry.blocks_revision) {
    measurePerfSpan("collision.updateBlocks", (): void => {
      for (const chunk_id of blockChunksChangedSince(blocks, entry.blocks_revision)) {
        entry.blockColumns.rebuildChunk(blocks, chunk_id);
      }
    });
    entry.blocks_revision = blocks.revision;
  }
}

function cachedWorldCollision(
  state: ILorahworldServerGameState,
  chunk_size: number,
): ICachedWorldCollision {
  const terrains = state.terrain.terrains;
  const cached = worldCollisionCache.get(terrains);
  if (cached && cached.blocks_ref === state.blocks) {
    updateWorldCollision(cached, state);
    return cached;
  }
  const entry: ICachedWorldCollision = buildWorldCollision(state, chunk_size);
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
 * voxel blocks — the heightfield view of its world collision: solid blocks
 * raise the ground to the top of their column, non-solid blocks (leaves)
 * are ignored. What spawns mobs and garrisons puts them on top of whatever
 * stands there with it. What moves through the world — mobs walking,
 * projectiles, dropped items, a monster's line of sight — reads the world
 * collision itself instead (`@/physics/collision/point-queries`), so it
 * goes under overhangs rather than over them.
 */
export function groundSamplerForGameState(
  state: ILorahworldServerGameState,
  chunk_size: number,
): TGroundHeightSampler {
  return cachedWorldCollision(state, chunk_size).sampler;
}

export default groundSamplerForGameState;
