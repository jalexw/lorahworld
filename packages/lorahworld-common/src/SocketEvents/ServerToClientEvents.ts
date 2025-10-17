import type { PlayerMovementEvent, PlayerStateUpdatedEvent } from "@/player";
import type {
  AnnouncePlayerJoinedEvent,
  AnnouncePlayerSpawnedEvent,
  AnnouncePlayerSpawnScheduledEvent,
} from "@/JoinGameRequest";
import type { TimeSyncEvent } from "./TimeSyncEvent";
import type { OnLoadTerrainEvent } from "@/world/Terrain";

export interface ServerToClientEvents {
  playerJoined: (event: AnnouncePlayerJoinedEvent) => void;
  playerLeft: (playerId: string) => void;
  playerMoved: (movement: PlayerMovementEvent) => void;
  playerSpawnScheduled: (event: AnnouncePlayerSpawnScheduledEvent) => void;
  playerSpawned: (event: AnnouncePlayerSpawnedEvent) => void;
  playerStateUpdated: (event: PlayerStateUpdatedEvent) => void;
  timeSync: (sync: TimeSyncEvent) => void;
  terrainLoaded: (event: OnLoadTerrainEvent) => void;
}
