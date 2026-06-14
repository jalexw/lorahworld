import { createUsernameSchema } from "@/player";
import { createWorldIdSchema } from "@/WorldDefinition";
import type { z as zod } from "zod";

export function createAnnounceWorldPlayerListEventSchema(z: typeof zod) {
  const playerListReferenceSchema = z.object({
    uid: z.string().uuid(),
    name: createUsernameSchema(z)
  }).required({
    uid: true,
    name: true
  }).strict();

  const playerListSchema = playerListReferenceSchema.array().readonly()
    .describe("A list of players connected to the indicated world on the game server.");

  return z
    .object({
      type: z.literal("worldPlayerList"),
      world: createWorldIdSchema(z),
      server_timestamp: z.number().nonnegative(),
      players: playerListSchema
    })
    .required({
      type: true,
      world: true,
      server_timestamp: true,
      players: true,
    })
    .strict();
}

export type AnnounceWorldPlayerListEvent = zod.infer<
  ReturnType<typeof createAnnounceWorldPlayerListEventSchema>
>;
