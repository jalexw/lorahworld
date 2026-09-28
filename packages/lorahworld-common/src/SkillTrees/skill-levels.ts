// skill-levels.ts
//
// The experience curve every skill tree shares: each level costs a little
// more than the last (level L takes `SKILL_TREE_LEVEL_EXPERIENCE_STEP × L`
// experience beyond level L - 1), and a tree tops out once it has granted a
// point for every rank it has to learn.

import type { SkillTreeId } from "./SkillTreeId";
import { getSkillTreeMaxLevel } from "./skill-registry";

/** Experience the first level costs; each later level costs this much more. */
export const SKILL_TREE_LEVEL_EXPERIENCE_STEP = 25 as const satisfies number;

/** Total experience needed to reach a level (0 for level 0). */
export function getExperienceForSkillLevel(level: number): number {
  const whole: number = Math.max(0, Math.floor(level));
  return (SKILL_TREE_LEVEL_EXPERIENCE_STEP * whole * (whole + 1)) / 2;
}

/** The level a tree's experience has reached, capped at its maximum. */
export function getSkillTreeLevel(tree_id: SkillTreeId, experience: number): number {
  const maxLevel: number = getSkillTreeMaxLevel(tree_id);
  let level: number = 0;
  while (level < maxLevel && experience >= getExperienceForSkillLevel(level + 1)) {
    level += 1;
  }
  return level;
}

export interface ISkillTreeLevelProgress {
  level: number;
  max_level: number;
  /** Experience earned since the current level was reached. */
  experience_into_level: number;
  /** Experience the next level costs in all (0 once the tree is maxed). */
  experience_for_next_level: number;
  /** 0..1 towards the next level (1 once maxed). */
  fraction: number;
}

/** Where a tree's experience stands between two levels, for the XP bar. */
export function getSkillTreeLevelProgress(
  tree_id: SkillTreeId,
  experience: number,
): ISkillTreeLevelProgress {
  const level: number = getSkillTreeLevel(tree_id, experience);
  const max_level: number = getSkillTreeMaxLevel(tree_id);
  if (level >= max_level) {
    return {
      level,
      max_level,
      experience_into_level: 0,
      experience_for_next_level: 0,
      fraction: 1,
    };
  }
  const floor: number = getExperienceForSkillLevel(level);
  const next: number = getExperienceForSkillLevel(level + 1);
  const experience_into_level: number = Math.max(0, experience - floor);
  const experience_for_next_level: number = next - floor;
  return {
    level,
    max_level,
    experience_into_level,
    experience_for_next_level,
    fraction: Math.min(1, experience_into_level / experience_for_next_level),
  };
}
