// GrantSkillExperienceRequest.ts
//
// The admin `grantSkillExperience` command (the chat's `/xp`): add
// experience to one of a player's skill trees, as if they had earned it.
// Sent as `grantSkillExperience(request, ack)` and validated as this object,
// so the server never trusts the arguments; refused for players that are not
// admins. `target` names the player exactly like healPlayer's (character
// name or uid; omitted means the requester). The player hears their new
// progress as a `skillsUpdated` — with a level-up toast when they cross one.

import { skillTreeIds } from "@/SkillTrees/SkillTreeId";
import type { z as zod } from "zod";
import {
  createAdminCommandTargetSchema,
  createPlayerTargetSchema,
} from "./HealPlayerRequest";

/**
 * The most experience one command may grant: comfortably past the top level
 * of any tree, so a single `/xp` can max one out while a typo cannot grant
 * an absurd number.
 */
export const GRANT_SKILL_EXPERIENCE_MAX_AMOUNT = 100_000 as const satisfies number;

export function createGrantSkillExperienceRequestSchema(z: typeof zod) {
  return z
    .object({
      tree_id: z.enum(skillTreeIds).describe("The skill tree to train."),
      amount: z
        .number()
        .int()
        .min(1)
        .max(GRANT_SKILL_EXPERIENCE_MAX_AMOUNT)
        .describe("How much experience to add."),
      target: createPlayerTargetSchema(z)
        .optional()
        .describe("Omitted (or undefined) trains the requesting player."),
    })
    .strict();
}

export type GrantSkillExperienceRequest = zod.infer<
  ReturnType<typeof createGrantSkillExperienceRequestSchema>
>;

/**
 * Acknowledgement of a `grantSkillExperience` command: the tree's total
 * experience and level afterwards, or a refusal (with a reason the caller
 * can show the player) when the requester is not an admin or names a
 * player who is not online.
 */
export function createGrantSkillExperienceResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        target: createAdminCommandTargetSchema(z),
        tree_id: z.enum(skillTreeIds),
        experience: z
          .number()
          .nonnegative()
          .describe("The tree's total experience after the grant."),
        level: z
          .number()
          .int()
          .nonnegative()
          .describe("The tree's level after the grant."),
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

export type GrantSkillExperienceResponse = zod.infer<
  ReturnType<typeof createGrantSkillExperienceResponseSchema>
>;
