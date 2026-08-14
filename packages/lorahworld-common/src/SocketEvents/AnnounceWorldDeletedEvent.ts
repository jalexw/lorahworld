// AnnounceWorldDeletedEvent.ts
//
// Broadcast to a world's room when an admin deletes that world, immediately
// before the sockets are removed from it. Receiving it means "the world you
// are playing in no longer exists" — the client responds by returning the
// player to the lobby and showing them the reason.

import { createWorldIdSchema } from "@/WorldDefinition";
import type { z as zod } from "zod";

export function createAnnounceWorldDeletedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("worldDeleted"),
      world: createWorldIdSchema(z).describe("Id of the deleted world."),
      reason: z
        .string()
        .min(1)
        .describe("Player-facing explanation of why they were kicked."),
    })
    .strict();
}

export type AnnounceWorldDeletedEvent = zod.infer<
  ReturnType<typeof createAnnounceWorldDeletedEventSchema>
>;
