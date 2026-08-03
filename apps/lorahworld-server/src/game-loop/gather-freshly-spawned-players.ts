import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";

export default function gatherFreshlySpawnedPlayers(
  state: ILorahworldServerGameState,
): Set<string> {
  const freshPlayers = new Set<string>();
  const server_tick: number = state.server_tick;
  for (const [uid, spawn_time] of Object.entries(
    state.player_scheduled_spawns,
  )) {
    if (!(uid in state.player_spawn_locations)) {
      continue;
    }
    if (spawn_time === server_tick) {
      freshPlayers.add(uid);
    }
  }
  return freshPlayers;
}
