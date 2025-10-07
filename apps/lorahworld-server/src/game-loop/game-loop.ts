import ServerConfigLoader, {
  type LorahworldServerConfig,
} from "@/utils/config";
import type {
  PlayerAppearanceDefinition,
  PlayerMovementEvent,
} from "@lorahworld/common/player";
import type { Socket } from "socket.io";
import type { LorahworldServer } from "@/lorahworld-server";
import { log, warn, error, verbose } from "@/utils/logger";
import setupGameLoopEventListeners from "./setup-game-loop-event-listeners";
import { scheduleNextTick } from "./schedule-next-tick";
import gameTick from "./game-tick";
import LorahworldServerGameState, {
  ILorahworldServerGameState,
  LorahworldServerGameStateController,
} from "./game-state";
import { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { IGameLoop, IStartGameLoopOpts } from "./IGameLoop";
import { TGameTickInput } from "./TGameTickEvaluator";
import { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";

const { tickrate, ticks_per_game_day, debug }: LorahworldServerConfig =
  ServerConfigLoader.load();

const milliseconds_per_tick: number = 1000 / tickrate;

// function spawnPlayer(socket: Socket, username: string, appearance: PlayerAppearanceDefinition): ServerPlayerState {
//   const playerId = socket.id; // or generate UUID
//   const player: ServerPlayerState = {
//     id: playerId,
//     socketId: playerId,
//     username,
//     position: [0, 0, 0], // spawn position
//     velocity: [0, 0, 0],
//     animation: "idle",
//     appearance,
//     lastUpdate: Date.now(),
//   };

//   log(`Spawning player '${username}' (websocket id: ${playerId})`)

//   players.set(playerId, player);

//   // Broadcast to all other players that a new player joined
//   socket.broadcast.emit("playerJoined", {
//     playerId: player.id,
//     username: player.username,
//     position: player.position,
//     appearance: player.appearance,
//   });

//   // Send current game state to the new player
//   const currentPlayers = Array.from(players.values())
//     .filter(p => p.id !== playerId)
//     .map(p => ({
//       id: p.id,
//       username: p.username,
//       position: p.position,
//       appearance: p.appearance,
//       animation: p.animation,
//     }));

//   socket.emit("gameState", { players: currentPlayers });

//   return player;
// }

// function updatePlayerMovement(io: LorahworldServer, playerId: string, position: [number, number, number], velocity: [number, number, number], animation: string) {
//   const player = players.get(playerId);
//   if (!player) return;

//   player.position = position;
//   player.velocity = velocity;
//   player.animation = animation;
//   player.lastUpdate = Date.now();

//   // Broadcast to all other players
//   io.to(player.socketId).emit("playerMoved", {
//     playerId,
//     position,
//     velocity,
//     animation,
//     timestamp: player.lastUpdate,
//   } satisfies PlayerMovementEvent);
// }

// function removePlayer(io: LorahworldServer, playerId: string) {
//   players.delete(playerId);
//   io.emit("playerLeft", playerId);
// }

export class GameLoop implements IGameLoop {
  private readonly server: LorahworldServer;
  private readonly _store: LorahworldServerGameStateController;
  private joinGameQueue: JoinGameRequest[];
  private playerInputsStack: ClientControlsInput[];

  public constructor(
    server: LorahworldServer,
    store: LorahworldServerGameStateController,
  ) {
    this.server = server;
    this._store = store;
    this.joinGameQueue = [];
    this.playerInputsStack = [];
  }

  public start({ initial_tick = 0 }: IStartGameLoopOpts): void {
    verbose(`Scheduling initial game tick at server time: '${initial_tick}'`);
    const store: LorahworldServerGameStateController = this._store;
    function state(): LorahworldServerGameState {
      return store.state;
    }

    function setState(state: ILorahworldServerGameState): void {
      store.state = state;
    }

    const gatherInputs = ((): readonly TGameTickInput[] => {
      const output: TGameTickInput[] = [];
      output.push(...this.joinGameQueue);
      this.joinGameQueue = [];
      output.push(...this.playerInputsStack);
      this.playerInputsStack = [];
      return output;
    }).bind(this);

    scheduleNextTick({
      getInputs: gatherInputs,
      server_time: initial_tick,
      process_tick: gameTick,
      server_config: this.server.config,
      lastTickProcessingTime: 0,
      state,
      setState,
      server: this.server,
    });
  }

  public setupEventListeners(): void {
    setupGameLoopEventListeners({
      server: this.server,
      addToJoinQueue: (joinGameRequest: JoinGameRequest): void => {
        this.joinGameQueue.push(joinGameRequest);
        return;
      },
      setLastPlayerInputs: (input: ClientControlsInput): void => {
        this.playerInputsStack.push(input);
        return;
      },
    });
  }
}

export default GameLoop;
