// whereabouts-audience.ts

import {
  getPlayerGameModeDefinition,
  type ILorahworldServerGameState,
} from "@lorahworld/common/GameState";

/**
 * Who may hear where a player is (`playerMoved`, `playerSpawned`,
 * `playerSpawnScheduled`): the whole world (undefined), or only the player
 * themselves when nobody else may see them (a spectator).
 */
export function whereaboutsAudience(
  state: Pick<ILorahworldServerGameState, "player_game_modes">,
  uid: string,
): string | undefined {
  return getPlayerGameModeDefinition(state, uid).visible ? undefined : uid;
}
