import { io, type Socket } from "socket.io-client";
import type { JoinGameRequest } from "@lorahworld/common/JoinGameRequest";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@lorahworld/common/SocketEvents";

class GameServerConnection {
  private readonly server: Socket;
  private readonly joinRequest: JoinGameRequest;

  public constructor(req: JoinGameRequest) {
    this.joinRequest = req;
    const { game_server_url } = this.joinRequest;
    this.server = io(game_server_url, {
      path: "/lorahworld.socket/",
      autoConnect: false,
    });
    this.server.connect();
  }

  public get username(): string {
    return this.joinRequest.username;
  }

  public get io(): Socket<ServerToClientEvents, ClientToServerEvents> {
    return this.server;
  }

  public connect() {
    this.io.connect();
  }

  public joinGame(details: JoinGameRequest): void {
    if (details.type !== "join") {
      throw new TypeError("Invalid object to initialize request to join game!");
    }
    this.io.send("message", JSON.stringify(details));
  }

  public leaveGame(): void {
    const leaveMessage = { type: "leave" };
    this.io.send("message", JSON.stringify(leaveMessage));
  }

  public sendInputs(): void {
    const inputsMessage = {
      type: "input",
    };
    this.io.send("message", JSON.stringify(inputsMessage));
  }
}

export default GameServerConnection;
