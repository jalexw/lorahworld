import { warn, log, verbose, error } from "@/utils/logger";
import type { LorahworldServerConfig } from "@/utils/config";
import type {
  IGameTickOutput,
  IGameTickRunOptions,
  TGameTickEvaluator,
  TGameTickInput,
} from "./TGameTickEvaluator";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import StateBuilder, { type ILorahworldServerGameState } from "@/game-state";
import type LorahworldServer from "@/lorahworld-server";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import simulate from "./simulate";
import postTickBroadcast from "./post-tick-broadcast";

function gameTick({
  inputs,
  server_config,
  debug = false,
  ...opts
}: IGameTickRunOptions): IGameTickOutput {
  const startTickRealWorldTime: number = Date.now();
  const server_time: number = opts.state.server_time;
  const initialState: ILorahworldServerGameState = opts.state;
  const stateBuilder = StateBuilder.fromGameState(initialState);

  const { ticks_per_game_day }: LorahworldServerConfig = server_config;

  if (debug && server_time % ticks_per_game_day === 0) {
    if (server_time === 0) {
      verbose("Start of game history! Game Tick = 0");
    }
    const fullDaysPassed = server_time / ticks_per_game_day;
    if (fullDaysPassed > 0) {
      verbose(`${fullDaysPassed} days have passed!`);
    }
    verbose(`Start of day ${fullDaysPassed}`);
  }

  if (
    debug &&
    server_time % Math.round(ticks_per_game_day / 24) === 0 &&
    server_time > 0
  ) {
    verbose(`One game hour has passed! Game Tick = ${server_time}`);
  }

  const newPlayersThisTick = new Set<string>();
  function spawnPlayer(joinEvent: JoinGameRequest): void {
    const username: string = joinEvent.username;
    verbose(`Modifying game state to add user '${username}'`);
    stateBuilder.spawnPlayer(joinEvent);
    newPlayersThisTick.add(username);
    return;
  }

  const latestNewInputByPlayer = new Map<string, ClientControlsInput>();
  function saveNewInputByPlayerIfLatest(input: ClientControlsInput) {
    if (!latestNewInputByPlayer.has(input.username)) {
      latestNewInputByPlayer.set(input.username, input);
    } else {
      const latestInputSeen = latestNewInputByPlayer.get(input.username)!;
      if (input.timestamp > latestInputSeen.timestamp) {
        latestNewInputByPlayer.set(input.username, input);
      }
    }
  }
  function overrideLatestInputsState(inputs: Map<string, ClientControlsInput>) {
    stateBuilder.setLatestPlayerInputs(inputs);
  }

  function processInputs(inputs: readonly TGameTickInput[]): void {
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
          spawnPlayer(input);
          continue;

        case "input":
          saveNewInputByPlayerIfLatest(input);
          continue;

        default:
          error(`Unhandled game input event!`);
          throw new Error("Unhandled game input event!");
      }
    }
    overrideLatestInputsState(latestNewInputByPlayer);
  }

  processInputs(inputs);

  /**
   * All inputs / modifications from clients should have now been applied. Simulating one tick...
   */
  const finalStateToSimulate: ILorahworldServerGameState =
    stateBuilder.exportState();
  const nextState: ILorahworldServerGameState = simulate(
    finalStateToSimulate,
    server_config,
  );
  if (server_time + 1 !== nextState.server_time) {
    throw new Error(
      "Expected game simulation step to have increased server time by 1!",
    );
  }

  if (newPlayersThisTick.size > 0) {
    if (
      initialState.users.length + newPlayersThisTick.size !==
      nextState.users.length
    ) {
      throw new Error("Game simulation did not spawn in new players!");
    }
  }

  /**
   * All physics, AI, etc. should have been calculated and updated
   */

  if (typeof opts.hooks?.onFinishSimulate === "function") {
    opts.hooks.onFinishSimulate(nextState);
  }

  /**
   * Broadcast state
   */
  postTickBroadcast({
    server: opts.server satisfies LorahworldServer,
    state: nextState,
    timestamp: startTickRealWorldTime,
    newPlayers: newPlayersThisTick,
  });

  /** onFinishTick Hook */
  if (typeof opts.hooks?.onFinishTick === "function") {
    opts.hooks.onFinishTick(nextState);
  }

  /**
   * End of game tick processing
   * Calculate how long this tick took based on system clock
   */
  const endTickRealWorldTime: number = Date.now();
  const tickProcessingTime: number =
    endTickRealWorldTime - startTickRealWorldTime;

  return {
    processing_duration: tickProcessingTime,
    stop: false,
    state: nextState,
  };
}

export default gameTick satisfies TGameTickEvaluator;
export { gameTick };
