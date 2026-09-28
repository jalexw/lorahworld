import type { z as zod } from "zod";
import { skillIds } from "@/SkillTrees/SkillId";
import { skillTreeIds } from "@/SkillTrees/SkillTreeId";

/**
 * Client → server request to put one of a tree's unspent points into one
 * of its skills (the skills dialog). Ignored unless the skill belongs to
 * the tree, is below its highest rank, its row is unlocked and its
 * prerequisites are met, and the tree has a point to spend (see
 * `SkillTrees/skill-points.ts`). The player hears their new progress as a
 * `skillsUpdated`. Stamped with the authenticated uid by the server.
 */
export function createSpendSkillPointRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("spendSkillPoint"),
      uid: z.string().uuid(),
      tree_id: z.enum(skillTreeIds),
      skill_id: z.enum(skillIds),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      tree_id: true,
      skill_id: true,
      timestamp: true,
    })
    .strict();
}

export type SpendSkillPointRequest = zod.infer<
  ReturnType<typeof createSpendSkillPointRequestSchema>
>;
