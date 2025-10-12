// IGameTickStateBroadcaster.ts

import type { AnnouncePlayerJoinedEvent } from "@lorahworld/common/JoinGameRequest";
import type { PlayerMovementEvent } from "@lorahworld/common/player";

export interface IGameTickStateBroadcaster {
  playerJoined(e: AnnouncePlayerJoinedEvent): void;
  playerMoved(e: PlayerMovementEvent): void;
  playerLeft(username: string): void;
}
