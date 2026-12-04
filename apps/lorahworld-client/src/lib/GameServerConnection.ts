// GameServerConnection.ts
//
// The client's connection to a game server: a Socket.IO socket (or the
// local one an offline game hands in) and a method per request the client
// sends. Built up in layers, one concern per file in
// `game-server-connection/`, each adding its requests to the one below:
//
//   GameServerConnectionCore  the socket, handshake auth, connect, ping
//   WorldActionRequests       moving, fighting, building, farming, talking
//   InventoryRequests         items, dressing, crafting, skills, abilities
//   LobbyRequests             characters and server / world queries
//   SocialRequests            chat, whispers, the party
//   WorldAdminCommands        world clocks, weather, settings, worlds
//   PlayerAdminCommands       a player's health, items, modes; the map editor
//
// Acknowledged requests go through `emitAcknowledged`, typed by the
// event's acknowledgement in `ClientToServerEvents`.

import { PlayerAdminCommands } from "./game-server-connection/PlayerAdminCommands";

export type {
  AccessTokenProvider,
  InsecureDevUidHandshake,
  GameServerConnectionAuth,
  GameServerConnectionHandlers,
} from "./game-server-connection/GameServerConnectionAuth";

class GameServerConnection extends PlayerAdminCommands {}

export default GameServerConnection;
