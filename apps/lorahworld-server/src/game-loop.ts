import ServerConfigLoader, { type LorahworldServerConfig } from "./config";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type { Server, Socket } from "socket.io";

const lorahworldServerConfig: LorahworldServerConfig =
  ServerConfigLoader.load();
const { tickrate, ticks_per_game_day } = lorahworldServerConfig;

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

let io: Server;

export function initializeGameLoop(socketServer: Server) {
  io = socketServer;
  startGameLoop();
}

function spawnPlayer(socket: Socket, username: string, appearance: PlayerAppearanceDefinition): ServerPlayerState {
  const playerId = socket.id; // or generate UUID
  const player: ServerPlayerState = {
    id: playerId,
    socketId: socket.id,
    username,
    position: [0, 0, 0], // spawn position
    velocity: [0, 0, 0],
    animation: "idle",
    appearance,
    lastUpdate: Date.now(),
  };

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

function updatePlayerMovement(playerId: string, position: [number, number, number], velocity: [number, number, number], animation: string) {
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
  });
}

function removePlayer(playerId: string) {
  players.delete(playerId);
  io.emit("playerLeft", { playerId });
}

function gameTick(): void {
  // Server-side game logic can go here
  // For example, physics validation, collision detection, etc.
}

function startGameLoop(): void {
  setInterval(() => {
    gameTick();
  }, milliseconds_per_tick);
}

export { spawnPlayer, updatePlayerMovement, removePlayer };
export default startGameLoop;
