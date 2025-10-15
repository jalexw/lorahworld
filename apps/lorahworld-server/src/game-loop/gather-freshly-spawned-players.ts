import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";

export default function gatherFreshlySpawnedPlayers(
  state: ILorahworldServerGameState,
): Set<string> {
  const freshPlayers = new Set<string>();
  const server_time: number = state.server_time;
  for (const [username, spawn_time] of Object.entries(
    state.player_scheduled_spawns,
  )) {
    if (!(username in state.player_spawn_locations)) {
      continue;
    }
    if (spawn_time === server_time) {
      freshPlayers.add(username);
    }
  }
  return freshPlayers;
}
