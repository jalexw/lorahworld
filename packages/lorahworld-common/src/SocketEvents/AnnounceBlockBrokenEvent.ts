import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createBlockCellPositionSchema } from "@/Blocks/Block";

/**
 * A block was broken (removed from its cell) by a player. Clients drop it
 * from their block store.
 */
export function createAnnounceBlockBrokenEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("blockBroken"),
      world: createWorldIdSchema(z),
      position: createBlockCellPositionSchema(z),
      by_uid: z
        .string()
        .uuid()
        .nullable()
        .describe("The player who broke the block, or null when the world itself did (a dungeon rift opening or closing)."),
      server_tick: z.number().nonnegative().int(),
      server_timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      world: true,
      position: true,
      by_uid: true,
      server_tick: true,
      server_timestamp: true,
    })
    .strict();
}

export type AnnounceBlockBrokenEvent = zod.infer<
  ReturnType<typeof createAnnounceBlockBrokenEventSchema>
>;
