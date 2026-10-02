import type { z as zod } from "zod";

/**
 * What a player's first spawn after joining resumes from, carried in the
 * game state between the join (which records it from the character's
 * persisted state) and the spawn (which consumes it): the health and mana
 * they left with (absent for a character who left dead, or never played —
 * they spawn at full), and where they come back: the spot they stood on
 * when they left this very world, or the spot a portal put them at (a
 * dungeon's way out sets them down by the rift they went in by) — instead
 * of the world's usual spawn. A later death respawns them fresh as usual;
 * the record is gone by then.
 */
export function createPlayerResumeStateSchema(z: typeof zod) {
  return z
    .object({
      health: z.number().positive().optional(),
      mana: z.number().nonnegative().optional(),
      position: z.tuple([z.number(), z.number(), z.number()]).optional(),
    })
    .strict();
}

export type PlayerResumeState = zod.infer<
  ReturnType<typeof createPlayerResumeStateSchema>
>;
