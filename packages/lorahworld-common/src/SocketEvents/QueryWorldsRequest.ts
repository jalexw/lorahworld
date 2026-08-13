// QueryWorldsRequest.ts
//
// The admin `queryWorlds` command: list every world stored on the server, for
// the client's admin worlds page. The command carries no arguments — the whole
// exchange is the acknowledgement, which is a refusal for players that are not
// admins. Each listed world pairs its stored definition with row metadata
// (creation time) and a snapshot of its live state (whether a worker is
// currently running it, and how many players are in it).

import { createWorldDefinitionSchema } from "@/WorldDefinition";
import type { z as zod } from "zod";

/** One world in a `queryWorlds` response. */
export function createWorldOverviewSchema(z: typeof zod) {
  return z
    .object({
      world: createWorldDefinitionSchema(z).describe(
        "The world's stored definition (id, name, terrain generator, clock).",
      ),
      created_at_ms: z
        .number()
        .nonnegative()
        .describe("Unix timestamp (ms) the world was created at."),
      is_loaded: z
        .boolean()
        .describe("Whether the world currently has a live worker running it."),
      player_count: z
        .number()
        .int()
        .nonnegative()
        .describe("Players currently in the world (0 when it is not loaded)."),
    })
    .strict();
}

export type WorldOverview = zod.infer<
  ReturnType<typeof createWorldOverviewSchema>
>;

/**
 * Acknowledgement of a `queryWorlds` command. Refused (with a reason the
 * caller can show the player) when the requester is not an admin.
 */
export function createQueryWorldsResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        worlds: z.array(createWorldOverviewSchema(z)),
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

export type QueryWorldsResponse = zod.infer<
  ReturnType<typeof createQueryWorldsResponseSchema>
>;
