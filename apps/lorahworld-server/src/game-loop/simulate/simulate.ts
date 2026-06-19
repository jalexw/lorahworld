import LorahworldServerGameStateBuilder, {
  type ILorahworldServerGameState,
} from "@lorahworld/common/GameState";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";

function simulate(
  state: ILorahworldServerGameState,
  config: LorahworldServerConfig,
  logger: ILogger
): ILorahworldServerGameState {
  const server_tick: number = state.server_tick;

  const newState: LorahworldServerGameStateBuilder =
    LorahworldServerGameStateBuilder.fromGameState({ state, config, logger });

  const { aliveStatus, livingPlayers, deadPlayers } =
    newState.gatherLivingAndDeadPlayers();

  /**
   * Clear inputs for dead players
   */
  newState.clearPlayerInputs([...deadPlayers.values()]);

  /**
   * Handle scheduling spawns for players that are dead
   */
  newState.scheduleDeadPlayerSpawns();

  /**
   * Handle initializing players for any scheduled spawns
   */
  newState.applyScheduledPlayerSpawns();

  /**
   * Compute new positions for living players
   */
  newState.updatePlayerPositions();

  return {
    ...newState.exportState(),
    server_tick: server_tick + 1,
  };
}

export { simulate, simulate as default };
