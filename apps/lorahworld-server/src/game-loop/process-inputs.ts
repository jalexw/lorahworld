import type { IGameStateBuilder } from "@lorahworld/common/GameState";
import type { TGameTickInput } from "./TGameTickEvaluator";
import { error, verbose } from "@/utils/logger";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";

export interface IProcessInputsOpts {
  state: IGameStateBuilder;
  inputs: readonly TGameTickInput[];
}

export interface IProcessInputsResult {
  newPlayersThisTick: Set<string>;
}

function saveNewInputByPlayerIfLatest(
  input: ClientControlsInput,
  latestNewInputByPlayer: Map<string, ClientControlsInput>,
) {
  if (!latestNewInputByPlayer.has(input.username)) {
    latestNewInputByPlayer.set(input.username, input);
  } else {
    const latestInputSeen = latestNewInputByPlayer.get(input.username)!;
    if (input.timestamp > latestInputSeen.timestamp) {
      latestNewInputByPlayer.set(input.username, input);
    }
  }
}

function schedulePlayerSpawn(
  joinEvent: JoinGameRequest,
  state: IGameStateBuilder,
  newPlayersThisTick: Set<string>,
): void {
  const username: string = joinEvent.username;
  verbose(`Modifying game state to add user '${username}'`);
  state.schedulePlayerSpawn(joinEvent, state.respawn_time);
  newPlayersThisTick.add(username);
  return;
}

export default function processInputs({
  inputs,
  state,
}: IProcessInputsOpts): IProcessInputsResult {
  const newPlayersThisTick = new Set<string>();
  const latestNewInputByPlayer = new Map<string, ClientControlsInput>();

  for (const input of inputs) {
    if (
      typeof input !== "object" ||
      !("type" in input) ||
      typeof input.type !== "string"
    ) {
      throw new TypeError(
        "Invalid shape for game input! Expected an object with a 'type' field!",
      );
    }

    switch (input.type) {
      case "join":
        state.schedulePlayerSpawn(input, state.respawn_time);
        continue;

      case "input":
        saveNewInputByPlayerIfLatest(input, latestNewInputByPlayer);
        continue;

      default:
        error(`Unhandled game input event!`);
        throw new Error("Unhandled game input event!");
    }
  }
  state.setLatestPlayerInputs(latestNewInputByPlayer);

  return {
    newPlayersThisTick,
  };
}
