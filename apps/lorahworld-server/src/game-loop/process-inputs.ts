import type { IGameStateBuilder } from "@lorahworld/common/GameState";
import type { TGameTickInput } from "./TGameTickEvaluator";
import { error, verbose, warn } from "@/utils/logger";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { PlayerLeftEvent } from "@lorahworld/common/SocketEvents";

export interface IProcessInputsOpts {
  state: IGameStateBuilder;
  inputs: readonly TGameTickInput[];
}

export interface IProcessInputsResult {
  newPlayersThisTick: Set<string>;
  playersLeavingThisTick: Set<string>;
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
  if (state.currentPlayers.has(username)) {
    warn(`Player '${username}' is already in the game! Cannot join again!`);
    return;
  }
  verbose(`[processInputs] Modifying game state to add user '${username}'`);
  state.joinGame(joinEvent);
  newPlayersThisTick.add(username);
  return;
}

function leaveGame(
  leaveEvent: PlayerLeftEvent,
  state: IGameStateBuilder,
  playersLeavingThisTick: Set<string>,
): void {
  const username: string = leaveEvent.username;
  verbose(`[processInputs] Modifying game state to remove user '${username}'`);
  state.leaveGame(username);
  playersLeavingThisTick.add(username);
  return;
}

// Filter inputs to remove events that do not need to be processed
// E.g. don't process movement inputs on the same tick as the user is leaving
function filterWastefulInputs(
  inputs: readonly TGameTickInput[],
): readonly TGameTickInput[] {
  const playersLeaving: Set<string> = new Set(
    inputs
      .filter((i) => i.type === "playerLeft")
      .map((e): string => e.username),
  );

  return inputs.filter((input): boolean => {
    if (input.type !== "playerLeft") {
      const username: string = input.username;
      if (playersLeaving.has(username)) {
        // don't include movement/join inputs if they're leaving this tick
        return false;
      }
    }
    return true;
  });
}

export default function processInputs({
  inputs,
  state,
}: IProcessInputsOpts): IProcessInputsResult {
  const newPlayersThisTick = new Set<string>();
  const latestNewInputByPlayer = new Map<string, ClientControlsInput>();
  const playersLeavingThisTick = new Set<string>();

  for (const input of filterWastefulInputs(inputs)) {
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

      case "playerLeft":
        leaveGame(input, state, playersLeavingThisTick);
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
    playersLeavingThisTick,
  };
}
