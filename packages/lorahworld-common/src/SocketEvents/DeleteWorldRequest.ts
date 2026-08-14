// DeleteWorldRequest.ts
//
// The admin `deleteWorld` command: permanently delete a world — its stored
// terrain and blocks included — kicking any players currently in it back to
// the lobby. Sent as positional socket arguments (`deleteWorld(world, ack)`)
// but validated as this object, so the server never trusts the argument. The
// whole exchange is the acknowledgement, which is a refusal for players that
// are not admins.
//
// Deleting the server's *default* world does not leave the server without a
// landing world: the default world is immediately re-created from scratch
// (fresh clock, the currently configured default terrain generator), which is
// how a long-lived server swaps its default world onto a newer terrain
// generator.

import { createWorldIdSchema } from "@/WorldDefinition";
import type { z as zod } from "zod";

export function createDeleteWorldRequestSchema(z: typeof zod) {
  return z
    .object({
      world: createWorldIdSchema(z).describe("Id of the world to delete."),
    })
    .strict();
}

export type DeleteWorldRequest = zod.infer<
  ReturnType<typeof createDeleteWorldRequestSchema>
>;

/**
 * Acknowledgement of a `deleteWorld` command. Refused (with a reason the
 * caller can show the player) when the requester is not an admin or the world
 * does not exist.
 */
export function createDeleteWorldResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        world: createWorldIdSchema(z).describe("Id of the deleted world."),
        kicked_players: z
          .number()
          .int()
          .nonnegative()
          .describe(
            "How many players were kicked back to the lobby by the deletion.",
          ),
        world_regenerated: z
          .boolean()
          .describe(
            "Whether the world was the server's default world and was re-created from scratch after deletion.",
          ),
      })
      .strict(),
    z
      .object({
        ok: z.literal(false),
        reason: z.string().min(1),
      })
      .strict(),
  ]);
}

export type DeleteWorldResponse = zod.infer<
  ReturnType<typeof createDeleteWorldResponseSchema>
>;
