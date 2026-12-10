import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type {
  TGameTickEvaluator,
  TGameTickInput,
  IGameTickHooks,
} from "./TGameTickEvaluator";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { StampedQueryTerrainRequest } from "@lorahworld/common/Terrain";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import type { IGameLoopProfiler } from "./IGameLoopProfiler";
import { paceNextTick } from "./tick-pacing";
import type { TerrainQueryQueue } from "./terrain-queries";
import type { BroadcastInterest } from "./interest";

export interface IScheduleNextTick {
  server_config: LorahworldServerConfig;
  world_id: WorldId,
  // The terrain generator id the world is stored with (optional; defaults to
  // config.default_terrain_generator downstream).
  terrain_generator?: string;
  // Unix timestamp (ms) the world's clock runs from, read once per tick: an
  // admin's setTime command rebases it while the loop is running.
  getWorldTimeEpochMs: () => number;
  process_tick: TGameTickEvaluator;
  broadcaster: IGameTickStateBroadcaster;
  // When the tick being scheduled is due, on `now`'s clock; unset = at once
  // (the loop's first tick). Ticks are paced against these deadlines, not
  // against how long the last tick took (see tick-pacing.ts).
  tickDueAt?: number;
  // Monotonic milliseconds; performance.now() unless a test injects one.
  now?: () => number;
  state: ILorahworldServerGameState;
  logger: ILogger;
  getInputs: () => readonly TGameTickInput[];
  getTerrainQueries?: () => readonly StampedQueryTerrainRequest[];
  hooks?: IGameTickHooks | undefined;
  // Checked before every tick; when it returns true the loop stops scheduling.
  // Used to halt a worker's loop on graceful shutdown.
  shouldStop?: () => boolean;
  // Invoked once when the loop stops because shouldStop() returned true,
  // with the state the loop stopped on (players still in it included).
  onStopped?: (state: ILorahworldServerGameState) => void;
  // Times every tick when set; it also takes over reporting ticks that run
  // over budget (with what they spent their time on).
  profiler?: IGameLoopProfiler;
  // Spare tick time to spend preloading chunks (see preload-chunks.ts);
  // unset = none.
  chunk_preload_budget_ms?: number;
  // What clients' terrain queries still owe, and the tick time to spend
  // answering them (see terrain-queries/); unset = answered in full
  terrain_query_queue?: TerrainQueryQueue;
  terrain_query_budget_ms?: number;
  // Who was in range of whom last tick (see interest/); unset = a fresh one
  // each tick
  broadcast_interest?: BroadcastInterest;
}

export function scheduleNextTick(opts: IScheduleNextTick): void {
  const {
    broadcaster,
    process_tick,
    server_config,
    world_id,
    terrain_generator,
    getWorldTimeEpochMs,
    state,
    getInputs,
    getTerrainQueries,
    hooks,
    logger,
    shouldStop,
    onStopped,
    profiler,
  } = opts;
  const { tickrate, debug }: LorahworldServerConfig = server_config;
  const milliseconds_per_tick: number = 1000 / tickrate;
  const now: () => number = opts.now ?? ((): number => performance.now());
  const due: number = opts.tickDueAt ?? now();

  function tick() {
    if (shouldStop && shouldStop()) {
      logger.verbose("Stop requested; halting game loop scheduling.");
      if (onStopped) {
        onStopped(state);
      }
      return;
    }

    profiler?.beginTick(state.server_tick);
    const inputs = getInputs();
    const terrain_queries = getTerrainQueries ? getTerrainQueries() : [];

    const runTick = () => process_tick({
      inputs,
      terrain_queries,
      server_config,
      world_id,
      terrain_generator,
      world_time_epoch_ms: getWorldTimeEpochMs(),
      broadcaster,
      debug,
      state,
      hooks,
      logger,
      chunk_preload_budget_ms: opts.chunk_preload_budget_ms,
      terrain_query_queue: opts.terrain_query_queue,
      terrain_query_budget_ms: opts.terrain_query_budget_ms,
      broadcast_interest: opts.broadcast_interest,
    });
    const tickResult = profiler ? profiler.measure("tick", runTick) : runTick();
    profiler?.endTick(tickResult.state);

    if (tickResult.stop) {
      logger.verbose("Received stop signal from game tick processing result!");
      return;
    }

    // A profiled loop reports its slow ticks itself, with their breakdown
    if (!profiler && tickResult.processing_duration >= milliseconds_per_tick) {
      logger.warn(
        `Can't keep up! Last tick took ${tickResult.processing_duration}ms to process! (desired time per tick: ${milliseconds_per_tick}ms)`,
      );
    }
    const pace = paceNextTick(due, milliseconds_per_tick, now());
    if (pace.skipped > 0) {
      logger.warn(
        `[${world_id}] Game loop fell ${pace.skipped} ticks behind; skipping them rather than catching up.`,
      );
    }
    scheduleNextTick({
      ...opts,
      state: tickResult.state,
      tickDueAt: pace.due,
    });
    return;
  }

  const delay: number = Math.max(0, due - now());
  if (opts.tickDueAt === undefined) {
    logger.verbose("Scheduled first tick for immediate execution!");
  }
  setTimeout(tick, delay);
  return;
}
