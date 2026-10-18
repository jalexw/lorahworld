import type {
  StampedQueryTerrainRequest,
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
import { countPerfEvent, measurePerfSpan } from "@lorahworld/common/Perf";
import loadUserChunk from "./load-user-chunk";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { WorldId } from "@lorahworld/common/WorldDefinition";

export interface IBroadcastTerrainDataInputs {
  broadcaster: IGameTickStateBroadcaster;
  terrain: readonly TerrainDefinition[];
  blocks?: readonly WorldBlockDefinition[];
  /** [chunk_x, chunk_y] pairs the payload covers (client-side dedupe). */
  chunks?: readonly [number, number][];
  /** Player to send the payload to; omitted = whole world (legacy). */
  to_uid?: string;
}

function broadcastTerrainData({
  broadcaster,
  terrain,
  blocks,
  chunks,
  to_uid,
}: IBroadcastTerrainDataInputs): void {
  if (terrain.length === 0 && (!blocks || blocks.length === 0)) {
    return;
  }
  broadcaster.terrainLoaded(
    {
      type: "onLoadTerrain",
      terrain,
      blocks: blocks ?? [],
      chunks: chunks ?? [],
    },
    to_uid,
  );
  return;
}

export interface ICreateTickTerrainMapInputs {
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  world_id: WorldId;
  // The terrain generator the world is stored with; defaults to the config's
  // default generator when unset or unknown.
  terrain_generator?: string;
  // Invoked for chunks generated for the first time by this tick's broadcasts
  onChunkGenerated?: TOnChunkTerrainGenerated;
}

/**
 * The TerrainMap a tick's chunk payloads are gathered through. Built once per
 * tick and shared across every recipient's payload, so a chunk generated for
 * one player this tick is reused (and persisted once) for the others.
 */
function createTickTerrainMap({
  state,
  config,
  world_id,
  terrain_generator,
  onChunkGenerated,
}: ICreateTickTerrainMapInputs): TerrainMap {
  return new TerrainMap(world_id, state.terrain, config, {
    onChunkGenerated,
    blocks: state.blocks,
    generator:
      terrain_generator && isKnownTerrainGeneratorId(terrain_generator)
        ? resolveTerrainGenerator(terrain_generator)
        : undefined,
  });
}

export interface IBroadcastChunkTerrainsDataInputs {
  broadcaster: IGameTickStateBroadcaster;
  chunks: Iterable<ChunkCoordinates>;
  state: ILorahworldServerGameState;
  terrainMap: TerrainMap;
  /** The player this payload is for (their room receives it, nobody else). */
  to_uid?: string;
}

function broadcastChunksTerrainData({
  broadcaster,
  chunks,
  state,
  terrainMap,
  to_uid,
}: IBroadcastChunkTerrainsDataInputs): void {
  const terrains = new Map<string, TerrainDefinition>();
  const blocks = new Map<string, WorldBlockDefinition>();
  const chunkPairs: [number, number][] = [];
  const visitedChunks = new Set<ChunkId>();
  measurePerfSpan("terrain.gatherChunks", (): void => {
    for (const chunk of chunks) {
      if (visitedChunks.has(chunk.chunk_id)) {
        continue;
      }
      visitedChunks.add(chunk.chunk_id);
      chunkPairs.push([chunk.x, chunk.y]);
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
  });
  countPerfEvent("terrain.payloads");
  countPerfEvent("terrain.chunksSent", chunkPairs.length);
  countPerfEvent("terrain.terrainsSent", terrains.size);
  countPerfEvent("terrain.blocksSent", blocks.size);
  // Handing the payload to the main thread copies it (structured clone)
  measurePerfSpan("terrain.post", () =>
    broadcastTerrainData({
      broadcaster,
      terrain: [...terrains.values()],
      blocks: [...blocks.values()],
      chunks: chunkPairs,
      to_uid,
    }),
  );
  return;
}

export interface IGatherChunksAroundPlayerInputs {
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  uid: string;
  /**
   * The chunk the player stood in before this border crossing: chunks
   * within the render distance of it were pushed then, so only the ones
   * entering range are gathered. Unset = the whole square (a join, a spawn).
   */
  previous_chunk?: readonly [number, number];
}

/**
 * The chunks within the configured render distance of a player — just the
 * ones newly in range when they crossed in from `previous_chunk` (one row
 * or column of the square for a step into a neighbour, instead of re-sending
 * all (2r+1)² chunks the client already holds on every crossing).
 */
function gatherChunksAroundPlayer({
  state,
  uid,
  config,
  previous_chunk,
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
      if (
        previous_chunk &&
        Math.abs(x - previous_chunk[0]) <= chunk_render_distance &&
        Math.abs(y - previous_chunk[1]) <= chunk_render_distance
      ) {
        continue; // in range before the crossing too: already pushed
      }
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
 * Floor of the cap on chunks a single queryTerrain request may ask for (and
 * a player may be owed at once), so a client — an admin's above all, whose
 * queries are not clamped around them — cannot have the server generate
 * (and persist) unbounded amounts of terrain.
 */
export const MAX_CHUNKS_PER_TERRAIN_QUERY = 1024 as const satisfies number;

/**
 * The cap on chunks one query may ask for: the floor above, raised to a
 * whole render-distance square when the configured distance cap needs more
 * (queries are answered a budget's worth per tick, so a bigger square no
 * longer means a longer tick).
 */
export function maxChunksPerTerrainQuery(config: LorahworldServerConfig): number {
  return Math.max(
    MAX_CHUNKS_PER_TERRAIN_QUERY,
    (2 * config.client_max_render_distance + 1) ** 2,
  );
}

export interface IGatherChunksForTerrainQueryInputs {
  query: StampedQueryTerrainRequest;
  config: LorahworldServerConfig;
  state: ILorahworldServerGameState;
  logger: ILogger;
}

interface IChunkRange {
  min: readonly [number, number];
  max: readonly [number, number];
}

/** A range clamped to the allowed square around a player, or null if disjoint. */
function clampRangeToSquare(
  range: IChunkRange,
  center: readonly [number, number],
  radius: number,
): IChunkRange | null {
  const min: [number, number] = [
    Math.max(range.min[0], center[0] - radius),
    Math.max(range.min[1], center[1] - radius),
  ];
  const max: [number, number] = [
    Math.min(range.max[0], center[0] + radius),
    Math.min(range.max[1], center[1] + radius),
  ];
  if (min[0] > max[0] || min[1] > max[1]) {
    return null;
  }
  return { min, max };
}

/**
 * Chunks covered by a client terrain query (truncated to the size cap).
 *
 * Non-admin queries are clamped to the chunks within
 * `config.client_max_render_distance` (Chebyshev) of the requesting player's
 * current position — the server-enforced counterpart of the client's render
 * distance setting. Admins may query terrain anywhere (e.g. to inspect a
 * world without joining the area). Clamping the ranges before iterating them
 * also bounds the work a hostile query can cause: every visited chunk is
 * within the allowed square (bounded area) or counted against the cap.
 */
function gatherChunksForTerrainQuery({
  query,
  config,
  state,
  logger,
}: IGatherChunksForTerrainQueryInputs): ChunkCoordinates[] {
  const chunk_size: number = config.chunk_size;

  let allowedCenter: readonly [number, number] | null = null;
  if (!query.is_admin) {
    const position = state.player_positions[query.uid]?.position;
    if (!position) {
      logger.warn(
        `Ignoring terrain query from player '${query.uid}': they have no position in this world to bound the query around.`,
      );
      return [];
    }
    const playerChunk = ChunkCoordinates.fromWorldPositionTuple(
      position,
      chunk_size,
    );
    allowedCenter = [playerChunk.x, playerChunk.y];
  }

  let clamped = false;
  const cap: number = maxChunksPerTerrainQuery(config);
  const chunks: ChunkCoordinates[] = [];
  for (const requested of query.ranges) {
    let range: IChunkRange | null = requested;
    if (allowedCenter) {
      range = clampRangeToSquare(
        requested,
        allowedCenter,
        config.client_max_render_distance,
      );
      if (!range) {
        clamped = true;
        continue;
      }
      clamped =
        clamped ||
        range.min[0] !== requested.min[0] ||
        range.min[1] !== requested.min[1] ||
        range.max[0] !== requested.max[0] ||
        range.max[1] !== requested.max[1];
    }
    for (let x = range.min[0]; x <= range.max[0]; x++) {
      for (let y = range.min[1]; y <= range.max[1]; y++) {
        if (chunks.length >= cap) {
          logger.warn(
            `Terrain query exceeded the ${cap} chunk cap; truncating response.`,
          );
          return chunks;
        }
        chunks.push(
          new ChunkCoordinates({ chunk_x: x, chunk_y: y, chunk_size }),
        );
      }
    }
  }
  if (clamped) {
    logger.verbose(
      `Terrain query from player '${query.uid}' reached beyond the ${config.client_max_render_distance}-chunk render distance cap; out-of-range chunks were dropped.`,
    );
  }
  return chunks;
}

export {
  broadcastTerrainData,
  broadcastTerrainData as default,
  broadcastChunksTerrainData,
  createTickTerrainMap,
  gatherChunksAroundPlayer,
  gatherChunksForTerrainQuery,
};
