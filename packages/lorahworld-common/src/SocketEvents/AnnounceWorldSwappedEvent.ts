// AnnounceWorldSwappedEvent.ts
//
// Sent to a socket whose player is being moved into another world — by the
// admin `swapWorld` command, or by stepping into a portal block. Receiving
// it means the server has recorded a pending destination for this player:
// the client clears its world-scoped stores and leaves-and-rejoins in place
// (the same remount the `worldDeleted` "rejoin" destination uses), and the
// server routes that next join into the destination world instead of the
// default one. A client that never rejoins simply stays where it is until
// the pending destination expires — the event is an invitation the server
// has prepared for, not a kick.

import { createWorldIdSchema } from "@/WorldDefinition";
import type { z as zod } from "zod";

export function createAnnounceWorldSwappedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("worldSwapped"),
      world: createWorldIdSchema(z).describe(
        "Id of the world the player is being moved into.",
      ),
      from_world: createWorldIdSchema(z).describe(
        "Id of the world the player is leaving.",
      ),
      reason: z
        .string()
        .min(1)
        .describe(
          "Player-facing explanation of the move (admin command, portal, …).",
        ),
    })
    .strict();
}

export type AnnounceWorldSwappedEvent = zod.infer<
  ReturnType<typeof createAnnounceWorldSwappedEventSchema>
>;
