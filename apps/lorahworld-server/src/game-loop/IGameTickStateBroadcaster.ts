// IGameTickStateBroadcaster.ts

import type {
  AnnouncePlayerJoinedServerEvent,
  AnnouncePlayerSpawnedEvent,
  AnnouncePlayerSpawnScheduledEvent,
} from "@lorahworld/common/SocketEvents";
import type {
  PlayerMovementEvent,
  PlayerStateUpdatedEvent,
} from "@lorahworld/common/player";
import type {
  WorldTimeSyncEvent,
  AnnounceWorldPlayerListEvent,
} from "@lorahworld/common/SocketEvents";
import type { OnLoadTerrainEvent } from "@lorahworld/common/Terrain";

export interface IGameTickStateBroadcaster {
  timeSync(e: WorldTimeSyncEvent): void;
  playerJoined(e: AnnouncePlayerJoinedServerEvent): void;
  playerMoved(e: PlayerMovementEvent): void;
  playerLeft(username: string, server_tick: number): void;
  playerList(e: AnnounceWorldPlayerListEvent): void;
  playerSpawned(e: AnnouncePlayerSpawnedEvent): void;
  playerSpawnScheduled(e: AnnouncePlayerSpawnScheduledEvent): void;
  playerStateUpdated(e: PlayerStateUpdatedEvent): void;
  terrainLoaded(e: OnLoadTerrainEvent): void;
}
