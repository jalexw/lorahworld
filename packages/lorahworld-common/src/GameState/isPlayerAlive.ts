import type { ILorahworldServerGameState } from "./game-state-schema";

function isPlayerAlive(state: ILorahworldServerGameState, username: string) {
  if (!state.users.includes(username)) {
    return false;
  }
  const server_time: number = state.server_time;

  const scheduled_spawn: number | undefined =
    state.player_scheduled_spawns[username];

  if (typeof scheduled_spawn !== "number") {
    return false;
  }

  if (server_time < scheduled_spawn) {
    return false;
  }

  if (
    username in state.player_positions &&
    state.player_positions[username] &&
    username in state.player_states &&
    state.player_states[username]
  ) {
    const player_state = state.player_states[username];

    if (player_state.health > 0) {
      return true;
    }
  }

  return false;
}

export interface IGatherLivingAndDeadPlayersResult {
  deadPlayers: Set<string>;
  livingPlayers: Set<string>;
  aliveStatus: Map<string, boolean>;
}

function gatherLivingAndDeadPlayers(
  state: ILorahworldServerGameState,
): IGatherLivingAndDeadPlayersResult {
  const aliveStatus: Map<string, boolean> = new Map<string, boolean>(
    new Set(state.users)
      .values()
      .map((u: string) => [u, isPlayerAlive(state, u)]),
  );
  const livingPlayers: Set<string> = new Set<string>();
  const deadPlayers: Set<string> = new Set<string>();

  for (const [username, alive] of aliveStatus) {
    if (alive) {
      livingPlayers.add(username);
    } else {
      deadPlayers.add(username);
    }
  }

  return { aliveStatus, livingPlayers, deadPlayers };
}

export { isPlayerAlive, isPlayerAlive as default };
export { gatherLivingAndDeadPlayers };
