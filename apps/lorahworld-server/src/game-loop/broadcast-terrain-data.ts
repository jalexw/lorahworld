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
import loadUserChunk from "./load-user-chunk";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { WorldId } from "@lorahworld/common/WorldDefinition";

export interface IBroadcastTerrainDataInputs {
  broadcaster: IGameTickStateBroadcaster;
  terrain: readonly TerrainDefinition[];
}

function broadcastTerrainData({
  broadcaster,
  terrain,
}: IBroadcastTerrainDataInputs): void {
  if (terrain.length === 0) {
    return;
  }
  broadcaster.terrainLoaded({
    type: "onLoadTerrain",
    terrain,
  });
  return;
}

export interface IBroadcastChunkTerrainsDataInputs {
  broadcaster: IGameTickStateBroadcaster;
  chunks: Iterable<ChunkCoordinates>;
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  world_id: WorldId;
  // Invoked for chunks generated for the first time by this broadcast
  onChunkGenerated?: TOnChunkTerrainGenerated;
}

function broadcastChunksTerrainData({
  broadcaster,
  chunks,
  state,
  config,
  world_id,
  onChunkGenerated,
}: IBroadcastChunkTerrainsDataInputs): void {
  const terrainMap = new TerrainMap(world_id, state.terrain, config, {
    onChunkGenerated,
  });
  const terrains = new Map<string, TerrainDefinition>();
  const visitedChunks = new Set<ChunkId>();
  for (const chunk of chunks) {
    if (visitedChunks.has(chunk.chunk_id)) {
      continue;
    }
    visitedChunks.add(chunk.chunk_id);
    for (const terrain of terrainMap.loadChunkTerrains(chunk)) {
      terrains.set(terrain.id, terrain);
    }
  }
  broadcastTerrainData({ broadcaster, terrain: [...terrains.values()] });
  return;
}

export interface IGatherChunksAroundPlayerInputs {
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  username: string;
}

/** All chunks within the configured render distance of a player */
function gatherChunksAroundPlayer({
  state,
  username,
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
    username,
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
