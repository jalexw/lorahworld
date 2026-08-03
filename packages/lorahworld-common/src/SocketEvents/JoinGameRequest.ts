import { createCharacterSchema } from "@/player";
import type { z as zod } from "zod";

/**
 * The `playerJoin` request a client sends over the socket. The client only
 * names the character it wants to play; the server resolves the character
 * (name + appearance) from the database and refuses the join if the character
 * does not belong to the authenticated user.
 */
export function createJoinGameRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("join"),
      uid: z.string().uuid(),
      character_id: z.string().uuid(),
    })
    .required({
      type: true,
      uid: true,
      character_id: true,
    })
    .strict();
}

export type JoinGameRequest = zod.infer<
  ReturnType<typeof createJoinGameRequestSchema>
>;

/**
 * A join request after the server has resolved the requested character. This
 * is what flows into the world worker's game loop; it never crosses the
 * client/server boundary.
 */
export function createWorldJoinRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("join"),
      uid: z.string().uuid(),
      character: createCharacterSchema(z),
    })
    .required({
      type: true,
      uid: true,
      character: true,
    })
    .strict();
}

export type WorldJoinRequest = zod.infer<
  ReturnType<typeof createWorldJoinRequestSchema>
>;
