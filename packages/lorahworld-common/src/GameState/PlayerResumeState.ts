import type { z as zod } from "zod";

/**
 * What a player's first spawn after joining resumes from, carried in the
 * game state between the join (which records it from the character's
 * persisted state) and the spawn (which consumes it): the health and mana
 * they left with, and — when they left this very world — where they stood,
 * so they come back on the spot instead of at a random spawn. A later death
 * respawns them fresh as usual; the record is gone by then.
 */
export function createPlayerResumeStateSchema(z: typeof zod) {
  return z
    .object({
      health: z.number().positive(),
      mana: z.number().nonnegative(),
      position: z.tuple([z.number(), z.number(), z.number()]).optional(),
    })
    .required({ health: true, mana: true })
    .strict();
}

export type PlayerResumeState = zod.infer<
  ReturnType<typeof createPlayerResumeStateSchema>
>;
