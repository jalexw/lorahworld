import { warn, log, verbose, error } from "@/utils/logger";
import type { LorahworldServerConfig } from "@/utils/config";
import type { IGameTickOutput, IGameTickRunOptions, TGameTickEvaluator, TGameTickInput } from "./TGameTickEvaluator";
import { AnnouncePlayerJoinedEvent, JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { ILorahworldServerGameState, LorahworldServerGameState } from "./game-state";
import type LorahworldServer from "@/lorahworld-server";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import { PlayerMovementEvent } from "@lorahworld/common/player/PlayerMovementEvent";
import simulate from "./simulate";

function gameTick({ inputs, server_time, server_config, debug = false, ...opts }: IGameTickRunOptions): IGameTickOutput {  
  const startTickRealWorldTime: number = Date.now();

  let state: LorahworldServerGameState = opts.state();
  const { ticks_per_game_day }: LorahworldServerConfig = server_config;

  if (debug && server_time % ticks_per_game_day === 0) {
    if (server_time === 0) {
      verbose("Start of game history! Game Tick = 0")
    }
    const fullDaysPassed = server_time / ticks_per_game_day;
    if (fullDaysPassed > 0) {
      verbose(`${fullDaysPassed} days have passed!`)
    }
    verbose(`Start of day ${fullDaysPassed}`)
  }

  if (debug && server_time % Math.round(ticks_per_game_day / 24) === 0) {
    verbose(`One game hour has passed! Game Tick = ${server_time}`)
  }

  const newPlayersThisTick = new Set<string>();
  function spawnPlayer(joinEvent: JoinGameRequest): void {
    verbose(`Modifying game state to add user '${joinEvent.username}'`);
    state.spawnPlayer(joinEvent);
    newPlayersThisTick.add(joinEvent.username);
    return;
  }

  const latestNewInputByPlayer = new Map<string, ClientControlsInput>();
  function saveNewInputByPlayerIfLatest(input: ClientControlsInput) {
    if (!latestNewInputByPlayer.has(input.username)) {
      latestNewInputByPlayer.set(input.username, input)
    } else {
      const latestInputSeen = latestNewInputByPlayer.get(input.username)!
      if (input.timestamp > latestInputSeen.timestamp) {
        latestNewInputByPlayer.set(input.username, input)
      }
    }
  }
  function overrideLatestInputsState(inputs: Map<string, ClientControlsInput>) {
    const state = opts.state();
    opts.setState(state.setLatestPlayerInputs(inputs))
  }



  function processInputs(inputs: readonly TGameTickInput[]) {
    for (const input of inputs) {
      if (typeof input !== 'object' || !("type" in input) || typeof input.type !== 'string') {
        throw new TypeError("Invalid shape for game input! Expected an object with a 'type' field!")
      }

      switch (input.type) {
        case "join":
          spawnPlayer(input);
          continue;

        case "input":
          saveNewInputByPlayerIfLatest(input)
          continue;

        default:
          error(`Unhandled game input event!`)
          throw new Error("Unhandled game input event!")
      }
    }
    overrideLatestInputsState(latestNewInputByPlayer);
  }

  processInputs(inputs);

  /**
   * All inputs / modifications from clients should have now been applied. Simulating one tick...
   */

  opts.setState(simulate(opts.state()))

  const server: LorahworldServer = opts.server;
  /**
   * Broadcast state
   */

  function broadcastNewPlayerJoinedEvent(username: string): void {
    verbose(`Emitting event for new player joining the server: '${username}'`)
    server.emit('playerJoined', {
      appearance: state.appearances[username]!,
      spawn_location: state.spawn_locations[username]!,
      username
    } satisfies AnnouncePlayerJoinedEvent)
  }

  function broadcastPlayerPosition(username: string): void {
    if (!username || !state.players[username]) {
      return;
    }
    const position = state.players[username].position;
    const velocity = state.players[username].velocity;
    server.emit('playerMoved', {
      animation: 'walking',
      position,
      velocity,
      username,
      timestamp: startTickRealWorldTime
    } satisfies PlayerMovementEvent)
  }

  for (const newPlayerUsername of newPlayersThisTick.values()) {
    broadcastNewPlayerJoinedEvent(newPlayerUsername);
  }

  for (const )

  /**
   * End of game tick processing
   */
  opts.setState(state);
  const endTickRealWorldTime: number = Date.now();
  const tickProcessingTime: number = endTickRealWorldTime - startTickRealWorldTime;

  return {
    processing_duration: tickProcessingTime,
    stop: false,
  }
}

export default gameTick satisfies TGameTickEvaluator;
export { gameTick }