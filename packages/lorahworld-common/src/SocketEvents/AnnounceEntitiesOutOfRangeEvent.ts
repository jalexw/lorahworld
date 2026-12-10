import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";

/**
 * Players and mobs that have gone out of range of the player this is sent to:
 * the server stops sending where they are (`playerMoved`, `mobStateUpdated`)
 * until they come back into range, so the client forgets them rather than
 * leave them standing frozen where it last saw them. Not a death or a
 * departure: a player who is out of range is still in the world (and in its
 * player list), and the mob is still alive. Sent only to that one player.
 */
export function createAnnounceEntitiesOutOfRangeEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("entitiesOutOfRange"),
      world: createWorldIdSchema(z),
      /** Uids of the players now out of range. */
      players: z.array(z.string().uuid()),
      /** Ids of the mobs now out of range. */
      mobs: z.array(z.string().uuid()),
      server_tick: z.number().nonnegative().int(),
    })
    .required({
      type: true,
      world: true,
      players: true,
      mobs: true,
      server_tick: true,
    })
    .strict();
}

export type AnnounceEntitiesOutOfRangeEvent = zod.infer<
  ReturnType<typeof createAnnounceEntitiesOutOfRangeEventSchema>
>;
