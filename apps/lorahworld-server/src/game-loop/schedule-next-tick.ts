import type { LorahworldServerConfig } from "@/utils/config";
import { warn, verbose, log, error } from "@/utils/logger";
import type {
  TGameTickEvaluator,
  TGameTickInput,
  IGameTickHooks,
} from "./TGameTickEvaluator";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";

export interface IScheduleNextTick {
  server_config: LorahworldServerConfig;
  process_tick: TGameTickEvaluator;
  broadcaster: IGameTickStateBroadcaster;
  lastTickProcessingTime: number;
  state: ILorahworldServerGameState;
  logger: ILogger;
  getInputs: () => readonly TGameTickInput[];
  getTerrainQueries?: () => readonly QueryTerrainRequest[];
  hooks?: IGameTickHooks | undefined;
}

export function scheduleNextTick({
  broadcaster,
  process_tick,
  server_config,
  lastTickProcessingTime,
  state,
  getInputs,
  getTerrainQueries,
  hooks,
  logger
}: IScheduleNextTick): void {
  const { tickrate, debug }: LorahworldServerConfig = server_config;
  const milliseconds_per_tick: number = 1000 / tickrate;

  function tick() {
    const inputs = getInputs();
    const terrain_queries = getTerrainQueries ? getTerrainQueries() : [];

    const tickResult = process_tick({
      inputs,
      terrain_queries,
      server_config,
      broadcaster,
      debug,
      state,
      hooks,
      logger
    });

    if (tickResult.stop) {
      verbose("Received stop signal from game tick processing result!");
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
      hooks,
      logger
    });
    return;
  }

  if (state.server_time === 0) {
    setTimeout(tick, 0);
    verbose("Scheduled first tick for immediate execution!");
    return;
  }
  if (lastTickProcessingTime >= milliseconds_per_tick) {
    warn(
      `Can't keep up! Last tick took ${lastTickProcessingTime}ms to process! (desired time per tick: ${milliseconds_per_tick}ms)`,
    );
    setTimeout(tick, 0);
  } else {
    const sleepDuration: number =
      milliseconds_per_tick - lastTickProcessingTime;
    // verbose(`Scheduling next tick for execution in ${sleepDuration}ms`)
    setTimeout(tick, sleepDuration);
  }
  return;
}
