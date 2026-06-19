import type { ILorahworldServerGameState } from "./game-state-schema";

function isPlayerAlive(state: ILorahworldServerGameState, uid: string) {
  if (!state.users.includes(uid)) {
    return false;
  }
  const server_tick: number = state.server_tick;

  const scheduled_spawn: number | undefined =
    state.player_scheduled_spawns[uid];

  if (typeof scheduled_spawn !== "number") {
    return false;
  }

  if (server_tick < scheduled_spawn) {
    return false;
  }

  if (
    uid in state.player_positions &&
    state.player_positions[uid] &&
    uid in state.player_states &&
    state.player_states[uid]
  ) {
    const player_state = state.player_states[uid];

    if (player_state.health > 0) {
      return true;
    }
  }

  return false;
}

export { isPlayerAlive, isPlayerAlive as default };
