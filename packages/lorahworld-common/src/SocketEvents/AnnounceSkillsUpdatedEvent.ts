import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createPlayerSkillsSchema } from "@/SkillTrees/SkillTreeProgress";

/**
 * A player's skill tree progress changed — experience earned, a point
 * spent, a tree reset — or they just joined: the whole progress, sent to
 * that player's own room only (nobody else sees it).
 */
export function createAnnounceSkillsUpdatedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("skillsUpdated"),
      world: createWorldIdSchema(z),
      uid: z.string().uuid(),
      skills: createPlayerSkillsSchema(z),
      server_tick: z.number().nonnegative().int(),
    })
    .required({
      type: true,
      world: true,
      uid: true,
      skills: true,
      server_tick: true,
    })
    .strict();
}

export type AnnounceSkillsUpdatedEvent = zod.infer<
  ReturnType<typeof createAnnounceSkillsUpdatedEventSchema>
>;
