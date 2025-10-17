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
import type {
  TimeSyncEvent,
  AnnouncePlayerListEvent,
} from "@lorahworld/common/SocketEvents";
import type { OnLoadTerrainEvent } from "@lorahworld/common/world/Terrain";

export interface IGameTickStateBroadcaster {
  timeSync(e: TimeSyncEvent): void;
  playerJoined(e: AnnouncePlayerJoinedEvent): void;
  playerMoved(e: PlayerMovementEvent): void;
  playerLeft(username: string, server_tick: number): void;
  playerList(e: AnnouncePlayerListEvent): void;
  playerSpawned(e: AnnouncePlayerSpawnedEvent): void;
  playerSpawnScheduled(e: AnnouncePlayerSpawnScheduledEvent): void;
  playerStateUpdated(e: PlayerStateUpdatedEvent): void;
  terrainLoaded(e: OnLoadTerrainEvent): void;
}
