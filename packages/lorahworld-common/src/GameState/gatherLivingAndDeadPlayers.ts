import type { ILorahworldServerGameState } from "./game-state-schema";
import isPlayerAlive from "./isPlayerAlive";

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

  for (const [uid, alive] of aliveStatus) {
    if (alive) {
      livingPlayers.add(uid);
    } else {
      deadPlayers.add(uid);
    }
  }

  return { aliveStatus, livingPlayers, deadPlayers };
}

export { gatherLivingAndDeadPlayers, gatherLivingAndDeadPlayers as default };
