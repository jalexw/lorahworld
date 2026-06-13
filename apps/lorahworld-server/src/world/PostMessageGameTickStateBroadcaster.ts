// PostMessageGameTickStateBroadcaster.ts
//
// The IGameTickStateBroadcaster used inside a world worker. The worker has no
// access to Socket.IO, so instead of emitting directly, each event is posted to
// the main thread, which relays it to the world's room (see WorldHandle). The
// payloads are exactly what the main thread passes to `emit`.

import type { IGameTickStateBroadcaster } from "@/game-loop";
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
import type { OnLoadTerrainEvent } from "@lorahworld/common/Terrain";
import type { TWorldBroadcastMessage } from "./world-messages";

class PostMessageGameTickStateBroadcaster implements IGameTickStateBroadcaster {
  private post(message: TWorldBroadcastMessage): void {
    // Global `postMessage` sends to the parent thread (no-op on the main
    // thread, but this class only ever runs inside a worker).
    postMessage(message);
  }

  public timeSync(e: TimeSyncEvent): void {
    this.post({ type: "broadcast", event: "timeSync", payload: e });
  }

  public playerJoined(e: AnnouncePlayerJoinedEvent): void {
    this.post({
      type: "broadcast",
      event: "playerJoined",
      payload: {
        type: "playerJoined",
        username: e.username,
        appearance: e.appearance,
      },
    });
  }

  public playerMoved(e: PlayerMovementEvent): void {
    this.post({ type: "broadcast", event: "playerMoved", payload: e });
  }

  public playerLeft(username: string, server_tick: number): void {
    this.post({
      type: "broadcast",
      event: "playerLeft",
      payload: { type: "playerLeft", server_tick, username },
    });
  }

  public playerList(e: AnnouncePlayerListEvent): void {
    this.post({ type: "broadcast", event: "playerList", payload: e });
  }

  public playerSpawned(e: AnnouncePlayerSpawnedEvent): void {
    this.post({ type: "broadcast", event: "playerSpawned", payload: e });
  }

  public playerSpawnScheduled(e: AnnouncePlayerSpawnScheduledEvent): void {
    this.post({ type: "broadcast", event: "playerSpawnScheduled", payload: e });
  }

  public playerStateUpdated(e: PlayerStateUpdatedEvent): void {
    this.post({ type: "broadcast", event: "playerStateUpdated", payload: e });
  }

  public terrainLoaded(e: OnLoadTerrainEvent): void {
    this.post({ type: "broadcast", event: "terrainLoaded", payload: e });
  }
}

export {
  PostMessageGameTickStateBroadcaster,
  PostMessageGameTickStateBroadcaster as default,
};
