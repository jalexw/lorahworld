import type { z as zod } from "zod";
import { skillIds, type SkillId } from "./SkillId";
import { skillTreeIds, type SkillTreeId } from "./SkillTreeId";

/**
 * A character's progress in one skill tree: the experience earned in it
 * (which decides its level, and so how many points there are to spend) and
 * the rank of each skill learned (absent = not learned).
 */
export function createSkillTreeProgressSchema(z: typeof zod) {
  return z
    .object({
      experience: z.number().nonnegative(),
      ranks: z.record(z.enum(skillIds), z.number().int().positive()),
    })
    .required({ experience: true, ranks: true })
    .strict();
}

/**
 * Everything a character has progressed in skill trees, keyed by tree; a
 * tree never trained is absent. Persisted with the character and sent to
 * its player on every change (`skillsUpdated`).
 */
export function createPlayerSkillsSchema(z: typeof zod) {
  return z.record(z.enum(skillTreeIds), createSkillTreeProgressSchema(z));
}

export interface SkillTreeProgress {
  experience: number;
  ranks: Partial<Record<SkillId, number>>;
}

export type PlayerSkills = Partial<Record<SkillTreeId, SkillTreeProgress>>;

/** Progress in a tree nobody has trained. */
export function createEmptySkillTreeProgress(): SkillTreeProgress {
  return { experience: 0, ranks: {} };
}

/** A character's progress in one tree, empty when they never trained it. */
export function getSkillTreeProgress(
  skills: PlayerSkills | null | undefined,
  tree_id: SkillTreeId,
): SkillTreeProgress {
  return skills?.[tree_id] ?? createEmptySkillTreeProgress();
}

/** The rank a character has in a skill (0 = not learned). */
export function getSkillRank(
  progress: SkillTreeProgress,
  skill_id: SkillId,
): number {
  return progress.ranks[skill_id] ?? 0;
}

/** A deep copy, so ops can hand back new progress without sharing state. */
export function clonePlayerSkills(skills: PlayerSkills): PlayerSkills {
  const copy: PlayerSkills = {};
  for (const tree_id of skillTreeIds) {
    const progress = skills[tree_id];
    if (progress) {
      copy[tree_id] = { experience: progress.experience, ranks: { ...progress.ranks } };
    }
  }
  return copy;
}
