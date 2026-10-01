// AnnounceWorldJoinedEvent.ts
//
// Sent to the joining socket alone the moment the server places it into a
// world — after the join is accepted, and *before* the socket enters that
// world's rooms. It is the boundary of a world session in the socket's
// (ordered) event stream: everything the socket received before it came
// from wherever it was before (the world it just left, or nowhere), and
// everything after it comes from the joined world. A socket leaves its old
// world's rooms when its playerLeave is handled, so events that old world
// broadcast while the client was still remounting after a `worldSwapped`
// all arrive ahead of this one.
//
// The client forgets every world-scoped thing it holds when this arrives,
// so a chunk payload, mob or crack still in flight from the previous world
// can never leak into the next one. It names the world the server actually
// chose (a swap destination that started being deleted falls back to the
// default world) and whose join it answers — the uid and the character —
// so a client only starts its session over on an announcement meant for
// its own player.

import { createWorldIdSchema } from "@/WorldDefinition";
import type { z as zod } from "zod";

export function createAnnounceWorldJoinedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("worldJoined"),
      uid: z
        .string()
        .uuid()
        .describe("The player (user id) whose join this answers."),
      character_id: z
        .string()
        .uuid()
        .describe("The character that player joined as."),
      world: createWorldIdSchema(z).describe(
        "Id of the world the socket's player was just placed into.",
      ),
    })
    .strict();
}

export type AnnounceWorldJoinedEvent = zod.infer<
  ReturnType<typeof createAnnounceWorldJoinedEventSchema>
>;
