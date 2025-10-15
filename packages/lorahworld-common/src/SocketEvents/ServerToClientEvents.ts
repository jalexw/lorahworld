import type { PlayerMovementEvent } from "@/player";
import type {
  AnnouncePlayerJoinedEvent,
  AnnouncePlayerSpawnedEvent,
  AnnouncePlayerSpawnScheduledEvent,
} from "@/JoinGameRequest";
import type { TimeSyncEvent } from "./TimeSyncEvent";

export interface ServerToClientEvents {
  playerJoined: (event: AnnouncePlayerJoinedEvent) => void;
  playerLeft: (playerId: string) => void;
  playerMoved: (movement: PlayerMovementEvent) => void;
  playerSpawnScheduled: (event: AnnouncePlayerSpawnScheduledEvent) => void;
  playerSpawned: (event: AnnouncePlayerSpawnedEvent) => void;
  timeSync: (sync: TimeSyncEvent) => void;
}
