import type { LorahworldServerConfig } from "@/utils/config";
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
  lastTickProcessingTime: number;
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
}

export function scheduleNextTick({
  broadcaster,
  process_tick,
  server_config,
  world_id,
  terrain_generator,
  getWorldTimeEpochMs,
  lastTickProcessingTime,
  state,
  getInputs,
  getTerrainQueries,
  hooks,
  logger,
  shouldStop,
  onStopped,
  profiler,
}: IScheduleNextTick): void {
  const { tickrate, debug }: LorahworldServerConfig = server_config;
  const milliseconds_per_tick: number = 1000 / tickrate;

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
      logger
    });
    const tickResult = profiler ? profiler.measure("tick", runTick) : runTick();
    profiler?.endTick(tickResult.state);

    if (tickResult.stop) {
      logger.verbose("Received stop signal from game tick processing result!");
      return;
    }
    const newState = tickResult.state;

    scheduleNextTick({
      getInputs,
      getTerrainQueries,
      process_tick,
      broadcaster,
      server_config,
      lastTickProcessingTime: tickResult.processing_duration,
      state: newState,
      world_id,
      terrain_generator,
      getWorldTimeEpochMs,
      hooks,
      logger,
      shouldStop,
      onStopped,
      profiler,
    });
    return;
  }

  if (state.server_tick === 0) {
    setTimeout(tick, 0);
    logger.verbose("Scheduled first tick for immediate execution!");
    return;
  }
  if (lastTickProcessingTime >= milliseconds_per_tick) {
    // A profiled loop reports its slow ticks itself, with their breakdown
    if (!profiler) {
      logger.warn(
        `Can't keep up! Last tick took ${lastTickProcessingTime}ms to process! (desired time per tick: ${milliseconds_per_tick}ms)`,
      );
    }
    setTimeout(tick, 0);
  } else {
    const sleepDuration: number =
      milliseconds_per_tick - lastTickProcessingTime;
    // verbose(`Scheduling next tick for execution in ${sleepDuration}ms`)
    setTimeout(tick, sleepDuration);
  }
  return;
}
