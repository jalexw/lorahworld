import ServerConfigLoader, { type LorahworldServerConfig } from "@/utils/config";
import type { PlayerAppearanceDefinition, PlayerMovementEvent } from "@lorahworld/common/player";
import type { Socket } from "socket.io";
import type { LorahworldServer } from "@/lorahworld-server";
import { log, warn, error, verbose } from '@/utils/logger';
import setupGameLoopEventListeners from "./setup-game-loop-event-listeners";
import { scheduleNextTick } from "./schedule-next-tick";
import gameTick from "./game-tick";

const { tickrate, ticks_per_game_day, debug }: LorahworldServerConfig =
  ServerConfigLoader.load();

const milliseconds_per_tick: number = 1000 / tickrate;

interface ServerPlayerState {
  id: string;
  socketId: string;
  username: string;
  position: [number, number, number];
  velocity: [number, number, number];
  animation: string;
  appearance: PlayerAppearanceDefinition;
  lastUpdate: number;
}

const players = new Map<string, ServerPlayerState>();

function spawnPlayer(socket: Socket, username: string, appearance: PlayerAppearanceDefinition): ServerPlayerState {
  const playerId = socket.id; // or generate UUID
  const player: ServerPlayerState = {
    id: playerId,
    socketId: playerId,
    username,
    position: [0, 0, 0], // spawn position
    velocity: [0, 0, 0],
    animation: "idle",
    appearance,
    lastUpdate: Date.now(),
  };

  log(`Spawning player '${username}' (websocket id: ${playerId})`)

  players.set(playerId, player);

  // Broadcast to all other players that a new player joined
  socket.broadcast.emit("playerJoined", {
    playerId: player.id,
    username: player.username,
    position: player.position,
    appearance: player.appearance,
  });

  // Send current game state to the new player
  const currentPlayers = Array.from(players.values())
    .filter(p => p.id !== playerId)
    .map(p => ({
      id: p.id,
      username: p.username,
      position: p.position,
      appearance: p.appearance,
      animation: p.animation,
    }));

  socket.emit("gameState", { players: currentPlayers });

  return player;
}

function updatePlayerMovement(io: LorahworldServer, playerId: string, position: [number, number, number], velocity: [number, number, number], animation: string) {
  const player = players.get(playerId);
  if (!player) return;

  player.position = position;
  player.velocity = velocity;
  player.animation = animation;
  player.lastUpdate = Date.now();

  // Broadcast to all other players
  io.to(player.socketId).emit("playerMoved", {
    playerId,
    position,
    velocity,
    animation,
    timestamp: player.lastUpdate,
  } satisfies PlayerMovementEvent);
}

function removePlayer(io: LorahworldServer, playerId: string) {
  players.delete(playerId);
  io.emit("playerLeft", playerId);
}


export interface IStartGameLoopOpts {
  initial_tick: number;
}

export interface IGameLoop {
  start(t: IStartGameLoopOpts): void;
}

export class GameLoop implements IGameLoop {
  private readonly server: LorahworldServer;

  public constructor(server: LorahworldServer) {
    this.server = server;
  }

  public start({ initial_tick = 0 }: IStartGameLoopOpts): void {
    verbose(`Scheduling initial game tick at server time: '${initial_tick}'`)
    scheduleNextTick({
      server_time: initial_tick,
      process_tick: gameTick,
      server_config: this.server.config,
      lastTickProcessingTime: 0
    })
  }

  public setupEventListeners(): void {
    setupGameLoopEventListeners({ server: this.server })
    return;
  }
}

export { spawnPlayer, updatePlayerMovement, removePlayer };
export default GameLoop
