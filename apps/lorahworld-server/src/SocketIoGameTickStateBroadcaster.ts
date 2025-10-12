import type LorahworldServer from "@/lorahworld-server";
import type { IGameTickStateBroadcaster } from "./game-loop";
import type { AnnouncePlayerJoinedEvent } from "@lorahworld/common/JoinGameRequest";
import type { PlayerMovementEvent } from "@lorahworld/common/player";

class SocketIoGameTickStateBroadcaster implements IGameTickStateBroadcaster {
  private server: LorahworldServer;

  public constructor(server: LorahworldServer) {
    this.server = server;
  }
  public playerJoined(e: AnnouncePlayerJoinedEvent): void {
    const { appearance, spawn_location, username } = e;
    this.server.emit("playerJoined", {
      appearance,
      spawn_location,
      username,
    } satisfies AnnouncePlayerJoinedEvent);
  }

  public playerMoved(e: PlayerMovementEvent): void {
    const { position, velocity, username, timestamp } = e;
    this.server.emit("playerMoved", {
      animation: "walking",
      position,
      velocity,
      username,
      timestamp,
    } satisfies PlayerMovementEvent);
  }

  public playerLeft(username: string): void {
    throw new Error("Method not implemented.");
  }
}

export {
  SocketIoGameTickStateBroadcaster,
  SocketIoGameTickStateBroadcaster as default,
};
