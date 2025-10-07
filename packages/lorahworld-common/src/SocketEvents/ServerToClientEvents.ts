import { createPlayerMovementEventSchema, PlayerMovementEvent } from "@/player";
import { createPlayerAppearanceDefinitionSchema, type PlayerAppearanceDefinition } from "@/player/player-appearance-definition";
import type { z as zod } from "zod";

export function createServerToClientsEventsSchema(z: typeof zod) {
  const positionSchema = z.tuple([z.number(), z.number(), z.number()]);

  return z.object({
    playerJoined: z.object({
      playerId: z.string(),
      username: z.string(),
      position: positionSchema,
      appearance: createPlayerAppearanceDefinitionSchema(z),
    }).required({
      playerId: true,
      username: true,
      appearance: true
    }),

    playerMoved: createPlayerMovementEventSchema(z),

    playerLeft: z.object({
      playerId: z.string(),
    }),
  })
}

export interface ServerToClientEvents {
  playerJoined: (playerId: string, username: string, appearance: PlayerAppearanceDefinition, position: [number, number, number]) => void;
  playerLeft: (playerId: string) => void;
  playerMoved: (movement: PlayerMovementEvent) => void;
}
