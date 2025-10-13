import LorahworldServerGameStateBuilder, {
  type ILorahworldServerGameState,
} from "@lorahworld/common/GameState";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";

function simulate(
  state: ILorahworldServerGameState,
  config: LorahworldServerConfig,
): ILorahworldServerGameState {
  const server_time: number = state.server_time;

  const newState: LorahworldServerGameStateBuilder =
    LorahworldServerGameStateBuilder.fromGameState(state, config);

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
  // newState.

  return {
    ...newState.exportState(),
    server_time: server_time + 1,
  };
}

export { simulate, simulate as default };
