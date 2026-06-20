import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";

export default function gatherUpcomingSpawns(
  state: ILorahworldServerGameState,
): Set<string> {
  const server_tick: number = state.server_tick;
  return new Set<string>(
    Object.entries(state.player_scheduled_spawns)
      .filter(([username, spawn_tick]): boolean => {
        if (!(username in state.player_spawn_locations)) {
          return false;
        }
        return typeof spawn_tick === "number" && spawn_tick > server_tick;
      })
      .map(([username, _]) => username),
  );
}
