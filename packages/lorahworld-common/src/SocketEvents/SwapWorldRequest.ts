// SwapWorldRequest.ts
//
// The admin `swapWorld` command: move the requesting player out of the world
// they are playing in and into another one. Sent as positional socket
// arguments (`swapWorld(world, create, ack)`) but validated as this object,
// so the server never trusts the arguments. The whole exchange is the
// acknowledgement, which is a refusal for players that are not admins.
//
// A swap to a world that does not exist yet is refused unless `create` is
// set — worlds are stored rows, and a typo'd id should read as a mistake,
// not silently mint a new world. With `create` set the world springs into
// existence when the swap lands: the first join into an unknown world id
// creates its row (fresh clock, the server's configured default terrain
// generator) exactly like the default world is created at boot.
//
// The command only *initiates* the swap: the server sends the player a
// `worldSwapped` event naming the destination, the client leaves and rejoins
// in place, and the join is routed into the destination world (see
// AnnounceWorldSwappedEvent.ts).

import { createWorldIdSchema } from "@/WorldDefinition";
import type { z as zod } from "zod";

export function createSwapWorldRequestSchema(z: typeof zod) {
  return z
    .object({
      world: createWorldIdSchema(z).describe(
        "Id of the world to move the player into.",
      ),
      create: z
        .boolean()
        .optional()
        .describe(
          "Allow the swap even when no world with this id exists yet — it is created when the swap lands.",
        ),
    })
    .strict();
}

export type SwapWorldRequest = zod.infer<
  ReturnType<typeof createSwapWorldRequestSchema>
>;

/**
 * Acknowledgement of a `swapWorld` command. Refused (with a reason the
 * caller can show the player) when the requester is not an admin, is not in
 * a world, is already in the named world, or names an unknown world without
 * `create`.
 */
export function createSwapWorldResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        world: createWorldIdSchema(z).describe(
          "Id of the world the player is being moved into.",
        ),
        created: z
          .boolean()
          .describe(
            "Whether no world with this id existed yet — the swap is creating it from scratch.",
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

export type SwapWorldResponse = zod.infer<
  ReturnType<typeof createSwapWorldResponseSchema>
>;
