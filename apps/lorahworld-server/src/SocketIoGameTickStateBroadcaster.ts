import type LorahworldServer from "@/lorahworld-server";
import type { IGameTickStateBroadcaster } from "./game-loop";
import type {
  AnnouncePlayerJoinedEvent,
  AnnouncePlayerSpawnedEvent,
  AnnouncePlayerSpawnScheduledEvent,
} from "@lorahworld/common/JoinGameRequest";
import type {
  PlayerMovementEvent,
  PlayerStateUpdatedEvent,
} from "@lorahworld/common/player";
import type {
  TimeSyncEvent,
  AnnouncePlayerListEvent,
} from "@lorahworld/common/SocketEvents";
import { createTimeSyncEventSchema } from "@lorahworld/common/SocketEvents/TimeSyncEvent.js";
import { z } from "zod";
import type { OnLoadTerrainEvent } from "@lorahworld/common/world/Terrain";

class SocketIoGameTickStateBroadcaster implements IGameTickStateBroadcaster {
  private server: LorahworldServer;

  public constructor(server: LorahworldServer) {
    this.server = server;
  }
  public playerJoined(e: AnnouncePlayerJoinedEvent): void {
    const { appearance, username } = e;
    this.server.emit("playerJoined", {
      appearance,
      username,
      type: "playerJoined",
    } satisfies AnnouncePlayerJoinedEvent);
  }

  public playerMoved(e: PlayerMovementEvent): void {
    const { position, velocity, username, server_tick, server_timestamp, last_input_sequence } = e;
    this.server.emit("playerMoved", {
      type: "playerMoved",
      position,
      velocity,
      username,
      server_tick,
      server_timestamp,
      last_input_sequence
    } satisfies PlayerMovementEvent);
  }

  public playerLeft(username: string, server_tick: number): void {
    if (typeof username !== "string") {
      throw new TypeError("Expected 'username' to be a string!");
    } else if (typeof server_tick !== "number") {
      throw new TypeError("Expected 'server_tick' to be a number!");
    }
    this.server.emit("playerLeft", {
      type: "playerLeft",
      server_tick,
      username,
    });
    return;
  }

  private static readonly timeSyncEventSchema = createTimeSyncEventSchema(z);

  public timeSync(e: TimeSyncEvent): void {
    const parsed =
      SocketIoGameTickStateBroadcaster.timeSyncEventSchema.safeParse(e);
    if (!parsed.success) {
      console.error(parsed.error);
      throw new TypeError("Invalid time sync event to broadcast!");
    }
    this.server.emit("timeSync", parsed.data satisfies TimeSyncEvent);
    return;
  } // end timeSync()

  public playerSpawned(e: AnnouncePlayerSpawnedEvent): void {
    this.server.emit("playerSpawned", e);
    return;
  }

  public playerSpawnScheduled(e: AnnouncePlayerSpawnScheduledEvent): void {
    this.server.emit("playerSpawnScheduled", e);
    return;
  }

  public playerStateUpdated(e: PlayerStateUpdatedEvent): void {
    this.server.emit("playerStateUpdated", e);
    return;
  }

  public terrainLoaded(e: OnLoadTerrainEvent): void {
    this.server.emit("terrainLoaded", e);
    return;
  }

  public playerList(e: AnnouncePlayerListEvent): void {
    this.server.emit("playerList", e);
    return;
  }

  // end of class SocketIoGameTickStateBroadcaster
}

export {
  SocketIoGameTickStateBroadcaster,
  SocketIoGameTickStateBroadcaster as default,
};
