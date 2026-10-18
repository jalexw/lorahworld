// stream-terrain.ts
//
// A tick's terrain streaming, each payload to the recipient's own room
// rather than the whole world (chunk payloads are heavy, and only that
// player needs them):
//
// 1. Players who joined or roamed into a new chunk are pushed the chunks
//    around them at once — the square the game is played in.
// 2. Client terrain queries (a render distance beyond that square) are
//    owed in the TerrainQueryQueue and answered a budget's worth per tick.
//
// One TerrainMap is shared across the tick's payloads so a chunk generated
// for one recipient is reused (and persisted once) for the others.

import type { ChunkId } from "@lorahworld/common/ChunkCoordinates";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { StampedQueryTerrainRequest } from "@lorahworld/common/Terrain";
import type TerrainMap from "@lorahworld/common/TerrainMap";
import type { TOnChunkTerrainGenerated } from "@lorahworld/common/TerrainMap";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import { countPerfEvent, measurePerfSpan } from "@lorahworld/common/Perf";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";
import { chunkPairFromId } from "./gather-players-who-changed-chunks";
import {
  broadcastChunksTerrainData,
  createTickTerrainMap,
  gatherChunksAroundPlayer,
} from "./broadcast-terrain-data";
import {
  answerTerrainQueries,
  enqueueTerrainQuery,
  TerrainQueryQueue,
} from "./terrain-queries";

export interface IStreamTerrainInputs {
  broadcaster: IGameTickStateBroadcaster;
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  world_id: WorldId;
  logger: ILogger;
  terrain_generator?: string;
  onChunkGenerated?: TOnChunkTerrainGenerated;
  justJoinedPlayers: ReadonlySet<string>;
  justRemovedPlayers: ReadonlySet<string>;
  playersWhoChangedChunks: ReadonlySet<string>;
  /** The chunk each player stood in before the tick (absent = push the whole square). */
  previousChunkIds?: ReadonlyMap<string, ChunkId>;
  terrainQueries: readonly StampedQueryTerrainRequest[];
  /** What earlier ticks still owe; unset = a fresh queue (nothing carries over). */
  queryQueue?: TerrainQueryQueue;
  /** Milliseconds this tick may spend answering queries; unset = answer everything now. */
  queryBudgetMs?: number;
  now?: () => number;
}

export default function streamTerrain(opts: IStreamTerrainInputs): void {
  const { broadcaster, state, config } = opts;
  const queue: TerrainQueryQueue = opts.queryQueue ?? new TerrainQueryQueue();
  for (const uid of opts.justRemovedPlayers) {
    queue.forget(uid);
  }
  for (const query of opts.terrainQueries) {
    enqueueTerrainQuery({ queue, query, state, config, logger: opts.logger });
  }
  const playersNeedingTerrain = new Set<string>([
    ...opts.justJoinedPlayers,
    ...opts.playersWhoChangedChunks,
  ]);
  if (playersNeedingTerrain.size === 0 && queue.owedCount() === 0) {
    return;
  }
  countPerfEvent("terrain.streamedPlayers", playersNeedingTerrain.size);
  countPerfEvent("terrain.queries", opts.terrainQueries.length);
  measurePerfSpan("terrain.stream", (): void => {
    const terrainMap: TerrainMap = createTickTerrainMap({
      state,
      config,
      world_id: opts.world_id,
      terrain_generator: opts.terrain_generator,
      onChunkGenerated: opts.onChunkGenerated,
    });
    for (const uid of playersNeedingTerrain) {
      // A joining player gets the whole square; a player crossing a border
      // only the chunks entering range (the rest were pushed before)
      const previous: ChunkId | undefined = opts.justJoinedPlayers.has(uid)
        ? undefined
        : opts.previousChunkIds?.get(uid);
      const chunks = gatherChunksAroundPlayer({
        state,
        config,
        uid,
        ...(previous ? { previous_chunk: chunkPairFromId(previous) } : {}),
      });
      if (chunks.length > 0) {
        broadcastChunksTerrainData({ broadcaster, chunks, state, terrainMap, to_uid: uid });
      }
    }
    if (queue.owedCount() > 0) {
      measurePerfSpan("terrain.answerQueries", () =>
        answerTerrainQueries({
          queue,
          state,
          config,
          broadcaster,
          terrainMap,
          budget_ms: opts.queryBudgetMs ?? Number.POSITIVE_INFINITY,
          now: opts.now ?? ((): number => performance.now()),
        }),
      );
    }
  });
}

export { streamTerrain };
