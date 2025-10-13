import prettyPrintStringList from "@/utils/prettyPrintStringList";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import { verbose, log } from "@/utils/logger";

export function debugLogGameState(
  state: ILorahworldServerGameState,
  positionWithinTick: "tick_start" | "tick_end",
): void {
  if (positionWithinTick === "tick_end") {
    verbose(`Finished processing server tick: '${state.server_time - 1}'`);
  } else if (positionWithinTick === "tick_start") {
    verbose(`Starting to process server tick: '${state.server_time}'`);
  }

  const users = new Set<string>(state.users);
  if (users.size > 0) {
    log(`Connected users: ${prettyPrintStringList([...users.values()])}`);
  } else {
    verbose("No connected users");
  }
}

export default debugLogGameState;
