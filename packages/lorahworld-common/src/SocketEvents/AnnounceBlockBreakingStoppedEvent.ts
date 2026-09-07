import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createBlockCellPositionSchema } from "@/Blocks/Block";

/**
 * A player stopped breaking a block before it gave way — they let go,
 * re-aimed, walked out of reach or died. Clients clear that player's crack
 * overlay. (A block that did give way is announced with blockBroken instead.)
 */
export function createAnnounceBlockBreakingStoppedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("blockBreakingStopped"),
      world: createWorldIdSchema(z),
      position: createBlockCellPositionSchema(z),
      by_uid: z.string().uuid(),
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

export type AnnounceBlockBreakingStoppedEvent = zod.infer<
  ReturnType<typeof createAnnounceBlockBreakingStoppedEventSchema>
>;
