import type {
  QueryTerrainRequest,
  TerrainDefinition,
} from "@lorahworld/common/Terrain";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";
import ChunkCoordinates, { type ChunkId } from "@lorahworld/common/ChunkCoordinates";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import TerrainMap, {
  type TOnChunkTerrainGenerated,
} from "@lorahworld/common/TerrainMap";
import {
  blocksInChunk,
  blockCellKey,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import {
  isKnownTerrainGeneratorId,
  resolveTerrainGenerator,
} from "@lorahworld/common/ChunkTerrainGenerator";
import loadUserChunk from "./load-user-chunk";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { WorldId } from "@lorahworld/common/WorldDefinition";

export interface IBroadcastTerrainDataInputs {
  broadcaster: IGameTickStateBroadcaster;
  terrain: readonly TerrainDefinition[];
  blocks?: readonly WorldBlockDefinition[];
}

function broadcastTerrainData({
  broadcaster,
  terrain,
  blocks,
}: IBroadcastTerrainDataInputs): void {
  if (terrain.length === 0 && (!blocks || blocks.length === 0)) {
    return;
  }
  broadcaster.terrainLoaded({
    type: "onLoadTerrain",
    terrain,
    blocks: blocks ?? [],
  });
  return;
}

export interface IBroadcastChunkTerrainsDataInputs {
  broadcaster: IGameTickStateBroadcaster;
  chunks: Iterable<ChunkCoordinates>;
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  world_id: WorldId;
  // The terrain generator the world is stored with; defaults to the config's
  // default generator when unset or unknown.
  terrain_generator?: string;
  // Invoked for chunks generated for the first time by this broadcast
  onChunkGenerated?: TOnChunkTerrainGenerated;
}

function broadcastChunksTerrainData({
  broadcaster,
  chunks,
  state,
  config,
  world_id,
  terrain_generator,
  onChunkGenerated,
}: IBroadcastChunkTerrainsDataInputs): void {
  const terrainMap = new TerrainMap(world_id, state.terrain, config, {
    onChunkGenerated,
    blocks: state.blocks,
    generator:
      terrain_generator && isKnownTerrainGeneratorId(terrain_generator)
        ? resolveTerrainGenerator(terrain_generator)
        : undefined,
  });
  const terrains = new Map<string, TerrainDefinition>();
  const blocks = new Map<string, WorldBlockDefinition>();
  const visitedChunks = new Set<ChunkId>();
  for (const chunk of chunks) {
    if (visitedChunks.has(chunk.chunk_id)) {
      continue;
    }
    visitedChunks.add(chunk.chunk_id);
    // Loading may generate the chunk (terrain AND blocks) on a miss, so the
    // chunk's blocks are gathered after the load.
    for (const terrain of terrainMap.loadChunkTerrains(chunk)) {
      terrains.set(terrain.id, terrain);
    }
    for (const block of blocksInChunk(state.blocks, chunk.chunk_id)) {
      const [x, y, z] = block.position;
      blocks.set(blockCellKey(x, y, z), block);
    }
  }
  broadcastTerrainData({
    broadcaster,
    terrain: [...terrains.values()],
    blocks: [...blocks.values()],
  });
  return;
}

export interface IGatherChunksAroundPlayerInputs {
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  uid: string;
}

/** All chunks within the configured render distance of a player */
function gatherChunksAroundPlayer({
  state,
  uid,
  config,
}: IGatherChunksAroundPlayerInputs): ChunkCoordinates[] {
  const chunk_render_distance = config.chunk_render_distance;
  if (
    typeof chunk_render_distance !== "number" ||
    !Number.isInteger(chunk_render_distance) ||
    isNaN(chunk_render_distance) ||
    chunk_render_distance < 0
  ) {
    throw new TypeError(
      "Expected 'chunk_render_distance' to be a valid non-negative integer",
    );
  }

  const chunk_size: number = config.chunk_size;

  const chunk = loadUserChunk({
    state,
    config,
    uid,
  });
  const chunks: ChunkCoordinates[] = [];
  for (
    let x = chunk.x - chunk_render_distance;
    x <= chunk.x + chunk_render_distance;
    x++
  ) {
    for (
      let y = chunk.y - chunk_render_distance;
      y <= chunk.y + chunk_render_distance;
      y++
    ) {
      chunks.push(
        new ChunkCoordinates({
          chunk_x: x,
          chunk_y: y,
          chunk_size,
        }),
      );
    }
  }
  return chunks;
}

/**
 * Upper bound on chunks a single queryTerrain request may load, so a client
 * cannot ask the server to generate (and persist) unbounded amounts of
 * terrain in one tick.
 */
export const MAX_CHUNKS_PER_TERRAIN_QUERY = 1024 as const satisfies number;

export interface IGatherChunksForTerrainQueryInputs {
  query: QueryTerrainRequest;
  config: LorahworldServerConfig;
  logger: ILogger;
}

/** Chunks covered by a client terrain query (truncated to the size cap) */
function gatherChunksForTerrainQuery({
  query,
  config,
  logger,
}: IGatherChunksForTerrainQueryInputs): ChunkCoordinates[] {
  const chunk_size: number = config.chunk_size;
  const chunks: ChunkCoordinates[] = [];
  for (const range of query.ranges) {
    for (let x = range.min[0]; x <= range.max[0]; x++) {
      for (let y = range.min[1]; y <= range.max[1]; y++) {
        if (chunks.length >= MAX_CHUNKS_PER_TERRAIN_QUERY) {
          logger.warn(
            `Terrain query exceeded the ${MAX_CHUNKS_PER_TERRAIN_QUERY} chunk cap; truncating response.`,
          );
          return chunks;
        }
        chunks.push(
          new ChunkCoordinates({ chunk_x: x, chunk_y: y, chunk_size }),
        );
      }
    }
  }
  return chunks;
}

export {
  broadcastTerrainData,
  broadcastTerrainData as default,
  broadcastChunksTerrainData,
  gatherChunksAroundPlayer,
  gatherChunksForTerrainQuery,
};
