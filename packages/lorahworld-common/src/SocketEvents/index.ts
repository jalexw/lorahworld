import type { z as zod } from "zod";
import type { PlayerAppearanceDefinition } from "../player";

export function createSocketEventsSchema(z: typeof zod) {
  const positionSchema = z.tuple([z.number(), z.number(), z.number()]);

  return {
    // Client to Server Events
    playerJoin: z.object({
      username: z.string(),
      appearance: z.object({}).passthrough(), // PlayerAppearanceDefinition
    }),

    playerMove: z.object({
      playerId: z.string(),
      position: positionSchema,
      velocity: positionSchema,
      animation: z.string(),
      timestamp: z.number(),
    }),

    playerLeave: z.object({
      playerId: z.string(),
    }),

    // Server to Client Events
    playerJoined: z.object({
      playerId: z.string(),
      username: z.string(),
      position: positionSchema,
      appearance: z.object({}).passthrough(),
    }),

    playerMoved: z.object({
      playerId: z.string(),
      position: positionSchema,
      velocity: positionSchema,
      animation: z.string(),
      timestamp: z.number(),
    }),

    playerLeft: z.object({
      playerId: z.string(),
    }),

    gameState: z.object({
      players: z.array(z.object({
        id: z.string(),
        username: z.string(),
        position: positionSchema,
        appearance: z.object({}).passthrough(),
        animation: z.string(),
      })),
    }),
  };
}

export type SocketEvents = ReturnType<typeof createSocketEventsSchema>;
