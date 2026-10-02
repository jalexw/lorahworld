import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createWorldBlockDefinitionSchema } from "@/Blocks/Block";

/**
 * A block appeared in the world — placed by a player. Clients apply it to
 * their block store (and their collision sampler picks it up on the next
 * rebuild).
 */
export function createAnnounceBlockPlacedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("blockPlaced"),
      world: createWorldIdSchema(z),
      block: createWorldBlockDefinitionSchema(z),
      by_uid: z
        .string()
        .uuid()
        .nullable()
        .describe("The player who placed the block, or null when the world itself did (a dungeon rift opening or closing)."),
      server_tick: z.number().nonnegative().int(),
      server_timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      world: true,
      block: true,
      by_uid: true,
      server_tick: true,
      server_timestamp: true,
    })
    .strict();
}

export type AnnounceBlockPlacedEvent = zod.infer<
  ReturnType<typeof createAnnounceBlockPlacedEventSchema>
>;
