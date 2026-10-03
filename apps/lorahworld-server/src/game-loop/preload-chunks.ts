// preload-chunks.ts
//
// Chunk preloading: in the time a tick has to spare, generate the chunks
// just beyond the square pushed to each player (render distance + 1), so
// the chunks a border crossing brings into range already exist and the
// crossing tick only gathers and posts them. Generation is the one cost a
// crossing still paid after the streaming fixes (1-18 ms for a column of
// 11 chunks, `terrain.generateBlocks`); here it is spread over quiet ticks
// a chunk at a time, nearest first, within a per-tick budget. A player who
// outruns it is no worse off than before: the crossing generates whatever
// is still missing.
//
// Preloaded chunks are ordinary generated chunks — kept in the state and
// persisted through onChunkGenerated — only sooner, and only one ring
// further out than streaming would reach.

import ChunkCoordinates, { type ChunkId } from "@lorahworld/common/ChunkCoordinates";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { TOnChunkTerrainGenerated } from "@lorahworld/common/TerrainMap";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import { countPerfEvent } from "@lorahworld/common/Perf";
import { createTickTerrainMap } from "./broadcast-terrain-data";

/** How many chunks past the pushed square are generated ahead of time. */
export const PRELOAD_RING_CHUNKS = 1 as const satisfies number;

/** Default milliseconds a tick may spend preloading. */
export const DEFAULT_CHUNK_PRELOAD_BUDGET_MS = 3 as const satisfies number;

/** A tick that has already run this long does not preload at all. */
export const PRELOAD_TICK_DEADLINE_MS = 10 as const satisfies number;

export interface IPreloadChunksOpts {
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  world_id: WorldId;
  terrain_generator?: string;
  onChunkGenerated?: TOnChunkTerrainGenerated;
  /** Stop starting new chunks once this much time has passed. */
  budget_ms: number;
  now: () => number;
}

// Per terrain record: the chunk each player's surroundings were last found
// complete around, so a player standing still costs no rescan
const completeAround = new WeakMap<object, Map<string, ChunkId>>();

/** The chunks within `radius` of a center, nearest rings first. */
function* chunksByRing(center: ChunkCoordinates, radius: number): Generator<[number, number]> {
  yield [center.x, center.y];
  for (let ring = 1; ring <= radius; ring++) {
    for (let dx = -ring; dx <= ring; dx++) {
      for (let dy = -ring; dy <= ring; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) === ring) {
          yield [center.x + dx, center.y + dy];
        }
      }
    }
  }
}

/** Generate missing chunks around every player until the budget runs out; returns how many. */
export function preloadChunksAroundPlayers(opts: IPreloadChunksOpts): number {
  const { state, config } = opts;
  const started: number = opts.now();
  const radius: number = config.chunk_render_distance + PRELOAD_RING_CHUNKS;
  let complete = completeAround.get(state.terrain.chunks);
  if (!complete) {
    complete = new Map();
    completeAround.set(state.terrain.chunks, complete);
  }
  let terrainMap: ReturnType<typeof createTickTerrainMap> | null = null;
  let generated = 0;
  for (const [uid, movement] of Object.entries(state.player_positions)) {
    const center = ChunkCoordinates.fromWorldPositionTuple(movement.position, config.chunk_size);
    if (complete.get(uid) === center.chunk_id) {
      continue;
    }
    let missing = false;
    for (const [chunk_x, chunk_y] of chunksByRing(center, radius)) {
      if (state.terrain.chunks[`(${chunk_x},${chunk_y})`]) {
        continue;
      }
      if (opts.now() - started >= opts.budget_ms) {
        missing = true;
        break;
      }
      terrainMap ??= createTickTerrainMap({
        state,
        config,
        world_id: opts.world_id,
        terrain_generator: opts.terrain_generator,
        onChunkGenerated: opts.onChunkGenerated,
      });
      terrainMap.loadChunkTerrains(
        new ChunkCoordinates({ chunk_x, chunk_y, chunk_size: config.chunk_size }),
      );
      generated += 1;
    }
    if (missing) {
      break; // out of budget: the rest waits for the next tick
    }
    complete.set(uid, center.chunk_id);
  }
  if (generated > 0) {
    countPerfEvent("terrain.chunksPreloaded", generated);
  }
  return generated;
}
