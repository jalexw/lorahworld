import ServerConfigLoader, { type LorahworldServerConfig } from "./config";
import type { PlayerAppearanceDefinition, PlayerMovementEvent } from "@lorahworld/common/player";
import type { Socket } from "socket.io";
import type { Server } from "./create-server";
import { log, warn, error, verbose } from './logger';

const lorahworldServerConfig: LorahworldServerConfig =
  ServerConfigLoader.load();
const { tickrate, ticks_per_game_day, debug } = lorahworldServerConfig;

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

function updatePlayerMovement(io: Server, playerId: string, position: [number, number, number], velocity: [number, number, number], animation: string) {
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

function removePlayer(io: Server, playerId: string) {
  players.delete(playerId);
  io.emit("playerLeft", playerId);
}

function gameTick(server_time: number): void {
  const startTickRealWorldTime: number = Date.now();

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

  const endTickRealWorldTime: number = Date.now();
  const tickProcessingTime: number = endTickRealWorldTime - startTickRealWorldTime;
}

export class GameLoop {
  private io: Server;
  private running: boolean = true;

  public constructor(io: Server) {
    this.io = io;
  }

  public start(initialTick: number = 0) {
    let tick: number = initialTick;
    while (this.running) {
      gameTick(tick);
      tick += 1;
    }
    log("Closed game loop")
  }
}

export { spawnPlayer, updatePlayerMovement, removePlayer };
export default GameLoop
