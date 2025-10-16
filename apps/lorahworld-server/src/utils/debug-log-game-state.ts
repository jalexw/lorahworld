import prettyPrintStringList from "@/utils/prettyPrintStringList";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import { verbose, log } from "@/utils/logger";
import printVector from "./printCoordinates";

function logPlayerPositions(state: ILorahworldServerGameState): string {
  let output: string = "Player Positions:\n";
  const movements = Object.values(state.player_positions);
  for (let i = 0; i < movements.length; i++) {
    const playerMovementData = movements[i];
    if (!playerMovementData) continue;
    output += `\t${playerMovementData.username} - ${printVector(playerMovementData.position)}`;
    if (i < movements.length - 1) {
      output += "\n";
    }
  }
  return output;
}

export function debugLogGameState(
  state: ILorahworldServerGameState,
  positionWithinTick: "tick_start" | "tick_end",
): void {
  const server_time: number = state.server_time;
  if (positionWithinTick === "tick_end") {
    verbose(`Finished processing server tick: '${state.server_time - 1}'`);
  } else if (positionWithinTick === "tick_start") {
    verbose(`Starting to process server tick: '${state.server_time}'`);
  }

  const users = new Set<string>(state.users);
  if (users.size > 0) {
    verbose(
      `Connected users at time '${server_time}': ${prettyPrintStringList([...users.values()])}`,
    );
    verbose(logPlayerPositions(state));
  } else {
    verbose(`No connected users at time '${server_time}'`);
  }
}

export default debugLogGameState;
