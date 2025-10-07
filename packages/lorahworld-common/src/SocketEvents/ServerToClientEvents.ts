import { createPlayerMovementEventSchema, PlayerMovementEvent } from "@/player";
import { createPlayerAppearanceDefinitionSchema, type PlayerAppearanceDefinition } from "@/player/player-appearance-definition";
import type { z as zod } from "zod";
import { AnnouncePlayerJoinedEvent } from "@/JoinGameRequest";

export interface ServerToClientEvents {
  playerJoined: (event: AnnouncePlayerJoinedEvent) => void;
  playerLeft: (playerId: string) => void;
  playerMoved: (movement: PlayerMovementEvent) => void;
}
