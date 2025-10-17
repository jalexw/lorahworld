import type { PlayerMovementEvent, PlayerStateUpdatedEvent } from "@/player";
import type {
  AnnouncePlayerJoinedEvent,
  AnnouncePlayerSpawnedEvent,
  AnnouncePlayerSpawnScheduledEvent,
} from "@/JoinGameRequest";
import type { TimeSyncEvent } from "./TimeSyncEvent";
import type { OnLoadTerrainEvent } from "@/world/Terrain";
import type { AnnouncePlayerListEvent } from "./AnnouncePlayerListEvent";

export interface ServerToClientEvents {
  playerJoined: (event: AnnouncePlayerJoinedEvent) => void;
  playerLeft: (playerId: string) => void;
  playerMoved: (movement: PlayerMovementEvent) => void;
  playerSpawnScheduled: (event: AnnouncePlayerSpawnScheduledEvent) => void;
  playerSpawned: (event: AnnouncePlayerSpawnedEvent) => void;
  playerStateUpdated: (event: PlayerStateUpdatedEvent) => void;
  playerList: (event: AnnouncePlayerListEvent) => void;
  timeSync: (sync: TimeSyncEvent) => void;
  terrainLoaded: (event: OnLoadTerrainEvent) => void;
}
