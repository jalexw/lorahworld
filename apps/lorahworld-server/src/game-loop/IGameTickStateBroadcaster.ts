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
  AnnounceBlockPlacedEvent,
  AnnounceBlockBrokenEvent,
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
  blockPlaced(e: AnnounceBlockPlacedEvent): void;
  blockBroken(e: AnnounceBlockBrokenEvent): void;
  /**
   * Chunk payloads are heavy and per-player, so they are sent to the one
   * player who needs them (`to_uid`) rather than the whole world. Omitting
   * the recipient falls back to a world-wide broadcast.
   */
  terrainLoaded(e: OnLoadTerrainEvent, to_uid?: string): void;
}
