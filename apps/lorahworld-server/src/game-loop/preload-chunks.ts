// preload-chunks.ts
//
// Chunk preloading: in the time a tick has to spare, generate the chunks
// just beyond what each player sees — the square pushed to them, or their
// client's render distance when its queries reach further (+ 1) — so the
// chunks a border crossing brings into range already exist and the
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
  /**
   * How far a player's client streams (its queries' reach, in chunks), when
   * further than the push radius; unset / undefined = the push radius.
   */
  queryRadius?: (uid: string) => number | undefined;
}


interface IPreloadProgress {
  /** The chunk and radius the player was last preloaded around. */
  around: `${ChunkId}:${number}`;
  /** Every ring inside this one is known complete (radius + 1 = all of them). */
  ring: number;
}

// Per terrain record: how far each player's surroundings are known to be
// complete, so a player standing still costs no rescan, and one whose
// preload ran out of budget resumes at the ring it stopped in rather than
// rescanning from their feet every tick (thousands of lookups at a large
// render distance)
const progressAround = new WeakMap<object, Map<string, IPreloadProgress>>();

/** The chunks exactly `ring` chunks (Chebyshev) from a center. */
function* chunksInRing(center: ChunkCoordinates, ring: number): Generator<[number, number]> {
  if (ring === 0) {
    yield [center.x, center.y];
    return;
  }
  for (let dx = -ring; dx <= ring; dx++) {
    const edge: boolean = Math.abs(dx) === ring;
    for (let dy = -ring; dy <= ring; dy += edge ? 1 : 2 * ring) {
      yield [center.x + dx, center.y + dy];
    }
  }
}

/** Generate missing chunks around every player, nearest rings first, until the budget runs out; returns how many. */
export function preloadChunksAroundPlayers(opts: IPreloadChunksOpts): number {
  const { state, config } = opts;
  const started: number = opts.now();
  let progress = progressAround.get(state.terrain.chunks);
  if (!progress) {
    progress = new Map();
    progressAround.set(state.terrain.chunks, progress);
  }
  let terrainMap: ReturnType<typeof createTickTerrainMap> | null = null;
  let generated = 0;
  let outOfBudget = false;
  for (const [uid, movement] of Object.entries(state.player_positions)) {
    const center = ChunkCoordinates.fromWorldPositionTuple(movement.position, config.chunk_size);
    const radius: number =
      Math.max(config.chunk_render_distance, opts.queryRadius?.(uid) ?? 0) + PRELOAD_RING_CHUNKS;
    const around = `${center.chunk_id}:${radius}` as const;
    let player: IPreloadProgress | undefined = progress.get(uid);
    if (player?.around !== around) {
      player = { around, ring: 0 };
      progress.set(uid, player);
    }
    for (; player.ring <= radius && !outOfBudget; player.ring++) {
      for (const [chunk_x, chunk_y] of chunksInRing(center, player.ring)) {
        if (state.terrain.chunks[`(${chunk_x},${chunk_y})`]) {
          continue;
        }
        if (opts.now() - started >= opts.budget_ms) {
          outOfBudget = true; // the rest of this ring waits for the next tick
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
      if (outOfBudget) {
        break; // without counting this ring complete
      }
    }
    if (outOfBudget) {
      break;
    }
  }
  if (generated > 0) {
    countPerfEvent("terrain.chunksPreloaded", generated);
  }
  return generated;
}
