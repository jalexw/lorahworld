import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createBlockCellPositionSchema } from "@/Blocks/Block";

/**
 * A player started breaking the block in a cell. It gives way after
 * `duration_seconds` of uninterrupted mining (then a blockBroken follows),
 * so clients draw the crack overlay on it paced to that duration. A player
 * breaks at most one block at a time: a new start from the same player
 * replaces their previous one.
 */
export function createAnnounceBlockBreakingStartedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("blockBreakingStarted"),
      world: createWorldIdSchema(z),
      position: createBlockCellPositionSchema(z),
      by_uid: z.string().uuid(),
      duration_seconds: z.number().nonnegative(),
      server_tick: z.number().nonnegative().int(),
      server_timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      world: true,
      position: true,
      by_uid: true,
      duration_seconds: true,
      server_tick: true,
      server_timestamp: true,
    })
    .strict();
}

export type AnnounceBlockBreakingStartedEvent = zod.infer<
  ReturnType<typeof createAnnounceBlockBreakingStartedEventSchema>
>;
