import { io, type Socket } from "socket.io-client";

export interface IGameServerConnectionSetupOpts {
  game_server_url: string
}

class GameServerConnection {
  private server: Socket;

  public constructor({ game_server_url }: IGameServerConnectionSetupOpts) {
    this.server = io(game_server_url, {
      path: "/lorahworld.socket/"
    })
  }

  public get io(): Socket {
    return this.server
  }
}

export default GameServerConnection;
