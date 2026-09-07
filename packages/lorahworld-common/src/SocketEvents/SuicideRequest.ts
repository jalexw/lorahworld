import type { z as zod } from "zod";

/**
 * Client → server request to kill the player's own character (the chat's
 * `/suicide` command), for when they are stuck or just want a fresh spawn.
 * Discrete like the combat actions, so it is never dropped. The server
 * stamps the uid from the authenticated socket before the request reaches
 * the game loop, which drops the player to zero health at once and lets the
 * ordinary respawn flow book their spawn; dead or unspawned players are
 * ignored.
 */
export function createSuicideRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("suicide"),
      uid: z.string().uuid(),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      timestamp: true,
    })
    .strict();
}

export type SuicideRequest = zod.infer<
  ReturnType<typeof createSuicideRequestSchema>
>;
