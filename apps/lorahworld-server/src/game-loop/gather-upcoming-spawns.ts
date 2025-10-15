import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";

export default function gatherUpcomingSpawns(
  state: ILorahworldServerGameState,
): Set<string> {
  const server_time: number = state.server_time;
  return new Set<string>(
    Object.entries(state.player_scheduled_spawns)
      .filter(([_, spawn_tick]): boolean => {
        return typeof spawn_tick === "number" && spawn_tick > server_time;
      })
      .map(([username, _]) => username),
  );
}
