// IGameTickStateBroadcaster.ts

import type {
  AnnouncePlayerJoinedWorldEvent,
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
  AnnounceMobStateEvent,
  AnnounceMobDespawnedEvent,
  AnnounceProjectileSpawnedEvent,
  AnnounceProjectileRemovedEvent,
  AnnounceEntityDamagedEvent,
} from "@lorahworld/common/SocketEvents";
import type { OnLoadTerrainEvent } from "@lorahworld/common/Terrain";

export interface IGameTickStateBroadcaster {
  timeSync(e: WorldTimeSyncEvent): void;
  playerJoinedWorld(e: AnnouncePlayerJoinedWorldEvent): void;
  playerMoved(e: PlayerMovementEvent): void;
  playerLeft(uid: string, server_tick: number): void;
  worldPlayerList(e: AnnounceWorldPlayerListEvent): void;
  playerSpawned(e: AnnouncePlayerSpawnedEvent): void;
  playerSpawnScheduled(e: AnnouncePlayerSpawnScheduledEvent): void;
  playerStateUpdated(e: PlayerStateUpdatedEvent): void;
  mobStateUpdated(e: AnnounceMobStateEvent): void;
  mobDespawned(e: AnnounceMobDespawnedEvent): void;
  projectileSpawned(e: AnnounceProjectileSpawnedEvent): void;
  projectileRemoved(e: AnnounceProjectileRemovedEvent): void;
  entityDamaged(e: AnnounceEntityDamagedEvent): void;
  terrainLoaded(e: OnLoadTerrainEvent): void;
}
