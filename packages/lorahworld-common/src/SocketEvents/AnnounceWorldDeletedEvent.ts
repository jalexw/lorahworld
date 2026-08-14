// AnnounceWorldDeletedEvent.ts
//
// Sent to each socket that was kicked out of a world an admin deleted, once
// the deletion has fully completed. Receiving it means "the world you were
// playing in no longer exists" — and the event says where the player goes
// next: back to the lobby, or straight into another world (when the deleted
// world was the server's default world, the freshly regenerated world that
// replaced it). The event is sent only after the deletion finishes, so a
// client that immediately rejoins the named world is never refused by the
// deletion-in-progress guard.

import { createWorldIdSchema } from "@/WorldDefinition";
import type { z as zod } from "zod";

/** Where a player kicked by a world deletion is sent. */
export function createWorldDeletedDestinationSchema(z: typeof zod) {
  return z.discriminatedUnion("kind", [
    z
      .object({
        kind: z.literal("lobby"),
      })
      .strict()
      .describe("Return the player to the lobby."),
    z
      .object({
        kind: z.literal("world"),
        world: createWorldIdSchema(z).describe(
          "Id of the world to send the player into.",
        ),
      })
      .strict()
      .describe("Send the player straight into another world."),
  ]);
}

export type WorldDeletedDestination = zod.infer<
  ReturnType<typeof createWorldDeletedDestinationSchema>
>;

export function createAnnounceWorldDeletedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("worldDeleted"),
      world: createWorldIdSchema(z).describe("Id of the deleted world."),
      reason: z
        .string()
        .min(1)
        .describe("Player-facing explanation of why they were kicked."),
      destination: createWorldDeletedDestinationSchema(z).describe(
        "Where the kicked player is sent — the lobby, or another world.",
      ),
    })
    .strict();
}

export type AnnounceWorldDeletedEvent = zod.infer<
  ReturnType<typeof createAnnounceWorldDeletedEventSchema>
>;
