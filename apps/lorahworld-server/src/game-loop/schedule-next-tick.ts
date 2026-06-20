import type { LorahworldServerConfig } from "@/utils/config";
import type {
  TGameTickEvaluator,
  TGameTickInput,
  IGameTickHooks,
} from "./TGameTickEvaluator";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";

export interface IScheduleNextTick {
  server_config: LorahworldServerConfig;
  world_id: WorldId,
  process_tick: TGameTickEvaluator;
  broadcaster: IGameTickStateBroadcaster;
  lastTickProcessingTime: number;
  state: ILorahworldServerGameState;
  player_appearances: Record<string, PlayerAppearanceDefinition>;
  player_usernames: Record<string, string>;
  logger: ILogger;
  getInputs: () => readonly TGameTickInput[];
  getTerrainQueries?: () => readonly QueryTerrainRequest[];
  hooks?: IGameTickHooks | undefined;
  // Checked before every tick; when it returns true the loop stops scheduling.
  // Used to halt a worker's loop on graceful shutdown.
  shouldStop?: () => boolean;
  // Invoked once when the loop stops because shouldStop() returned true.
  onStopped?: () => void;
}

export function scheduleNextTick({
  broadcaster,
  process_tick,
  server_config,
  world_id,
  player_appearances,
  player_usernames,
  lastTickProcessingTime,
  state,
  getInputs,
  getTerrainQueries,
  hooks,
  logger,
  shouldStop,
  onStopped,
}: IScheduleNextTick): void {
  const { tickrate, debug }: LorahworldServerConfig = server_config;
  const milliseconds_per_tick: number = 1000 / tickrate;

  function tick() {
    if (shouldStop && shouldStop()) {
      logger.verbose("Stop requested; halting game loop scheduling.");
      if (onStopped) {
        onStopped();
      }
      return;
    }

    const inputs = getInputs();
    const terrain_queries = getTerrainQueries ? getTerrainQueries() : [];

    const tickResult = process_tick({
      inputs,
      terrain_queries,
      server_config,
      world_id,
      player_appearances,
      player_usernames,
      broadcaster,
      debug,
      state,
      hooks,
      logger
    });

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
      player_appearances,
      player_usernames,
      lastTickProcessingTime: tickResult.processing_duration,
      state: newState,
      world_id,
      hooks,
      logger,
      shouldStop,
      onStopped,
    });
    return;
  }

  if (state.server_tick === 0) {
    setTimeout(tick, 0);
    logger.verbose("Scheduled first tick for immediate execution!");
    return;
  }
  if (lastTickProcessingTime >= milliseconds_per_tick) {
    logger.warn(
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
