import type { IGameStateBuilder } from "@lorahworld/common/GameState";
import type { TGameTickInput } from "./TGameTickEvaluator";
import { error, verbose } from "@/utils/logger";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";

export interface IProcessInputsOpts {
  state: IGameStateBuilder;
  inputs: readonly TGameTickInput[];
}

export interface IProcessInputsResult {
  newPlayersThisTick: Set<string>;
}

const DEBUG_SAVING_CLIENT_CONTROLS_INPUT = false as const satisfies boolean;

function saveNewInputByPlayerIfLatest(
  input: ClientControlsInput,
  latestNewInputByPlayer: Map<string, ClientControlsInput>,
) {
  function setInput() {
    const username: string = input.username;
    if (DEBUG_SAVING_CLIENT_CONTROLS_INPUT) {
      verbose(
        `[processInputs] Updating client controls input for player '${username}'...`,
      );
    }
    latestNewInputByPlayer.set(username, input);
  }

  const latestInputSeen: ClientControlsInput | undefined =
    latestNewInputByPlayer.get(input.username);
  if (!latestInputSeen) {
    setInput();
  } else {
    if (input.timestamp > latestInputSeen.timestamp) {
      setInput();
    }
  }
}

function joinGame(
  joinEvent: JoinGameRequest,
  state: IGameStateBuilder,
  newPlayersThisTick: Set<string>,
): void {
  const username: string = joinEvent.username;
  verbose(`[processInputs] Modifying game state to add user '${username}'`);
  state.joinGame(joinEvent);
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
        joinGame(input, state, newPlayersThisTick);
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
