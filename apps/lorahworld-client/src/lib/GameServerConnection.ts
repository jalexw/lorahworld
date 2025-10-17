import { io, type Socket } from "socket.io-client";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@lorahworld/common/SocketEvents";
import { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import { QueryTerrainRequest } from "@lorahworld/common/world/Terrain";

class GameServerConnection {
  private readonly server: Socket<ServerToClientEvents, ClientToServerEvents>;
  private readonly joinRequest: JoinGameRequest;
  public readonly game_server_url: string;

  public constructor(req: JoinGameRequest) {
    if (req.type !== "join") {
      throw new TypeError("Invalid object to initialize request to join game!");
    }

    this.joinRequest = req;
    this.game_server_url = this.joinRequest.game_server_url;
    this.server = io(this.game_server_url, {
      path: "/lorahworld.socket/",
      autoConnect: false,
    });
    this.connect();
  }

  private get username(): string {
    return this.joinRequest.username;
  }

  private get appearance(): PlayerAppearanceDefinition {
    return this.joinRequest.appearance;
  }

  public get io(): Socket<ServerToClientEvents, ClientToServerEvents> {
    return this.server;
  }

  public connect() {
    this.io.connect();
  }

  public joinGame(): void {
    this.io.emit("playerJoin", {
      appearance: this.appearance,
      type: "join",
      username: this.username,
      game_server_url: this.game_server_url,
    });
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
  }
}

export default GameServerConnection;
