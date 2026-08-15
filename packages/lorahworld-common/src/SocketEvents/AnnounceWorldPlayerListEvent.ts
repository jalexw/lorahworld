import { createCharacterNameSchema, createPlayerAppearanceDefinitionSchema } from "@/player";
import { createWorldIdSchema } from "@/WorldDefinition";
import type { z as zod } from "zod";

export function createAnnounceWorldPlayerListEventSchema(z: typeof zod) {
  const playerListReferenceSchema = z.object({
    uid: z.string().uuid(),
    character_id: z.string().uuid(),
    character_name: createCharacterNameSchema(z),
    // Every player in a world has a resolved character, so unlike the
    // server-level player list the appearance is always present. Carrying it
    // here is what lets a client that joins late render the players already
    // in the world (their playerJoinedWorld events happened before it
    // connected).
    character_appearance: createPlayerAppearanceDefinitionSchema(z)
  }).required({
    uid: true,
    character_id: true,
    character_name: true,
    character_appearance: true
  }).strict();

  const playerListSchema = playerListReferenceSchema.array().readonly()
    .describe("A list of players connected to the indicated world on the game server.");

  return z
    .object({
      type: z.literal("worldPlayerList"),
      world: createWorldIdSchema(z),
      server_timestamp: z.number().nonnegative(),
      server_tick: z.number().nonnegative().int(),
      players: playerListSchema
    })
    .required({
      type: true,
      world: true,
      server_timestamp: true,
      server_tick: true,
      players: true,
    })
    .strict();
}

export type AnnounceWorldPlayerListEvent = zod.infer<
  ReturnType<typeof createAnnounceWorldPlayerListEventSchema>
>;
