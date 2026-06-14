import type { PlayerMovementEvent, PlayerStateUpdatedEvent } from "@/player";
import type {
  AnnouncePlayerJoinedEvent,
  AnnouncePlayerSpawnedEvent,
  AnnouncePlayerSpawnScheduledEvent,
} from "@/JoinGameRequest";
import type { WorldTimeSyncEvent } from "./WorldTimeSyncEvent";
import type { OnLoadTerrainEvent } from "@/Terrain";
import type { AnnounceServerPlayerListEvent } from "./AnnounceServerPlayerListEvent";
import type { PlayerLeftEvent } from "./LeaveGameEvent";
import type { AnnounceWorldPlayerListEvent } from "./AnnounceWorldPlayerListEvent";

export interface ServerToClientEvents {
  playerJoined: (event: AnnouncePlayerJoinedEvent) => void;
  playerLeft: (event: PlayerLeftEvent) => void;
  playerMoved: (movement: PlayerMovementEvent) => void;
  playerSpawnScheduled: (event: AnnouncePlayerSpawnScheduledEvent) => void;
  playerSpawned: (event: AnnouncePlayerSpawnedEvent) => void;
  playerStateUpdated: (event: PlayerStateUpdatedEvent) => void;
  serverPlayerList: (event: AnnounceServerPlayerListEvent) => void;
  worldPlayerList: (event: AnnounceWorldPlayerListEvent) => void;
  timeSync: (sync: WorldTimeSyncEvent) => void;
  terrainLoaded: (event: OnLoadTerrainEvent) => void;
}
