// answer-terrain-queries.ts
//
// Taking client terrain queries into the TerrainQueryQueue, and sending what
// it owes a budget's worth per tick.

import ChunkCoordinates from "@lorahworld/common/ChunkCoordinates";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { StampedQueryTerrainRequest } from "@lorahworld/common/Terrain";
import type TerrainMap from "@lorahworld/common/TerrainMap";
import type { ILogger } from "@lorahworld/common/ILogger";
import { countPerfEvent } from "@lorahworld/common/Perf";
import type { IGameTickStateBroadcaster } from "../IGameTickStateBroadcaster";
import {
  broadcastChunksTerrainData,
  gatherChunksForTerrainQuery,
  maxChunksPerTerrainQuery,
} from "../broadcast-terrain-data";
import { chunkRing, type TChunkPair, type TerrainQueryQueue } from "./TerrainQueryQueue";

/** Default milliseconds a tick spends sending the chunks clients asked for. */
export const DEFAULT_TERRAIN_QUERY_BUDGET_MS = 4 as const satisfies number;

/** Most chunks in one queried terrain payload (a tick may send several). */
export const MAX_CHUNKS_PER_TERRAIN_PAYLOAD = 64 as const satisfies number;

function playerChunk(
  state: ILorahworldServerGameState,
  uid: string,
  chunk_size: number,
): TChunkPair | null {
  const position = state.player_positions[uid]?.position;
  if (!position) {
    return null;
  }
  const chunk = ChunkCoordinates.fromWorldPositionTuple(position, chunk_size);
  return [chunk.x, chunk.y];
}

export interface IEnqueueTerrainQueryInputs {
  queue: TerrainQueryQueue;
  query: StampedQueryTerrainRequest;
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  logger: ILogger;
}

/** Owe the querying player the chunks they may ask for (clamped around them unless an admin). */
export function enqueueTerrainQuery({ queue, query, state, config, logger }: IEnqueueTerrainQueryInputs): void {
  const chunks = gatherChunksForTerrainQuery({ query, config, state, logger });
  queue.enqueue(
    query.uid,
    chunks.map((chunk): TChunkPair => [chunk.x, chunk.y]),
    {
      is_admin: query.is_admin,
      center: playerChunk(state, query.uid, config.chunk_size),
      max_owed: maxChunksPerTerrainQuery(config),
      max_radius: config.client_max_render_distance,
    },
  );
}

export interface IAnswerTerrainQueriesInputs {
  queue: TerrainQueryQueue;
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  broadcaster: IGameTickStateBroadcaster;
  terrainMap: TerrainMap;
  /** Stop starting new chunks once this much time has passed (Infinity = send everything). */
  budget_ms: number;
  now: () => number;
}

/**
 * Send what the queue owes, nearest chunks first, until the budget is
 * spent — always at least one chunk a tick, so a queue drains however busy
 * the world is. A chunk that does not exist yet is generated here, one at a
 * time, so generating counts against the budget. A non-admin's chunk that
 * has fallen out of range of where they now stand is dropped (their client
 * has moved on), as is everything owed to a non-admin with no position.
 * Returns how many chunks were sent.
 */
export function answerTerrainQueries({
  queue,
  state,
  config,
  broadcaster,
  terrainMap,
  budget_ms,
  now,
}: IAnswerTerrainQueriesInputs): number {
  const started: number = now();
  let sent = 0;
  const spent = (): boolean => sent > 0 && now() - started >= budget_ms;
  for (const uid of queue.playersInTurn()) {
    if (spent()) {
      break;
    }
    const is_admin: boolean = queue.isAdmin(uid);
    const center: TChunkPair | null = playerChunk(state, uid, config.chunk_size);
    if (!is_admin && !center) {
      countPerfEvent("terrain.queryChunksDropped", queue.owedCount(uid));
      queue.clear(uid);
      continue;
    }
    let batch: ChunkCoordinates[] = [];
    const post = (): void => {
      if (batch.length > 0) {
        broadcastChunksTerrainData({ broadcaster, chunks: batch, state, terrainMap, to_uid: uid });
        batch = [];
      }
    };
    while (!spent()) {
      const pair: TChunkPair | undefined = queue.shift(uid);
      if (!pair) {
        break;
      }
      if (!is_admin && center && chunkRing(pair, center) > config.client_max_render_distance) {
        countPerfEvent("terrain.queryChunksDropped");
        continue;
      }
      const chunk = new ChunkCoordinates({ chunk_x: pair[0], chunk_y: pair[1], chunk_size: config.chunk_size });
      terrainMap.loadChunkTerrains(chunk);
      batch.push(chunk);
      sent += 1;
      if (batch.length >= MAX_CHUNKS_PER_TERRAIN_PAYLOAD) {
        post();
      }
    }
    post();
  }
  if (sent > 0) {
    countPerfEvent("terrain.queryChunksAnswered", sent);
  }
  return sent;
}
