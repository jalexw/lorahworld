// IGameTickStateBroadcaster.ts

import type {
  AnnouncePlayerJoinedEvent,
  AnnouncePlayerSpawnedEvent,
  AnnouncePlayerSpawnScheduledEvent,
} from "@lorahworld/common/JoinGameRequest";
import type {
  PlayerMovementEvent,
  PlayerStateUpdatedEvent,
} from "@lorahworld/common/player";
import type { TimeSyncEvent } from "@lorahworld/common/SocketEvents";

export interface IGameTickStateBroadcaster {
  playerJoined(e: AnnouncePlayerJoinedEvent): void;
  playerMoved(e: PlayerMovementEvent): void;
  playerLeft(username: string): void;
  timeSync(e: TimeSyncEvent): void;
  playerSpawned(e: AnnouncePlayerSpawnedEvent): void;
  playerSpawnScheduled(e: AnnouncePlayerSpawnScheduledEvent): void;
  playerStateUpdated(e: PlayerStateUpdatedEvent): void;
}
