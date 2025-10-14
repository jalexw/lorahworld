import type { PlayerMovementEvent } from "@/player";
import type { AnnouncePlayerJoinedEvent } from "@/JoinGameRequest";
import type { TimeSyncEvent } from "./TimeSyncEvent";

export interface ServerToClientEvents {
  playerJoined: (event: AnnouncePlayerJoinedEvent) => void;
  playerLeft: (playerId: string) => void;
  playerMoved: (movement: PlayerMovementEvent) => void;
  timeSync: (sync: TimeSyncEvent) => void;
}
