import type { z as zod } from "zod";
import { skillTreeIds } from "@/SkillTrees/SkillTreeId";

/**
 * Client → server request to take back every point spent in one skill tree
 * to spend again (the skills dialog's reset). The tree's experience — and so
 * its level and its number of points — is kept. The player hears their new
 * progress as a `skillsUpdated`. Stamped with the authenticated uid by the
 * server.
 */
export function createResetSkillTreeRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("resetSkillTree"),
      uid: z.string().uuid(),
      tree_id: z.enum(skillTreeIds),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      tree_id: true,
      timestamp: true,
    })
    .strict();
}

export type ResetSkillTreeRequest = zod.infer<
  ReturnType<typeof createResetSkillTreeRequestSchema>
>;
