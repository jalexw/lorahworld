import { io, type Socket } from "socket.io-client";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@lorahworld/common/SocketEvents";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { QueryTerrainRequest } from "@lorahworld/common/Terrain";
import type { GameServerConnectionSettingsFormData } from "./GameServerConnectionSettings";
import { PlayerAppearanceDefinition } from "./PlayerAppearanceDefinition";

class GameServerConnection {
  protected readonly server: Socket<ServerToClientEvents, ClientToServerEvents>;
  protected readonly game_server_url: string;
  protected readonly game_server_password: string | undefined;

  public constructor(
    settings: GameServerConnectionSettingsFormData
  ) {
    this.game_server_url = settings.game_server_url;
    this.game_server_password = settings.game_server_password;
    this.server = io(this.game_server_url, {
      path: "/lorahworld.socket/",
      autoConnect: false
    });
    this.connect();
  }

  public get io(): Socket<ServerToClientEvents, ClientToServerEvents> {
    return this.server;
  }

  public connect() {
    this.io.connect();
  }

  public joinGame(joinGame: JoinGameRequest): void {
    this.io.emit("playerJoin", joinGame);
  }

  public leaveGame(): void {
    this.io.emit("playerLeave");
    return;
  }

  public sendInputs(playerMoveInputEvent: ClientControlsInput): void {
    this.io.emit("playerMove", playerMoveInputEvent);
    return;
  }

  public queryTerrain(query: QueryTerrainRequest) {
    this.io.emit("queryTerrain", query);
    return;
  }

  public queryPlayer(uid: string) {
    this.io.emit('queryPlayer', uid);
    return;
  }

  public setUsername(username: string) {
    this.io.emit('setUsername', username);
    return;
  }

  public setAppearance(appearance: PlayerAppearanceDefinition) {
    this.io.emit('setAppearance', appearance);
    return;
  }
}

export default GameServerConnection;
