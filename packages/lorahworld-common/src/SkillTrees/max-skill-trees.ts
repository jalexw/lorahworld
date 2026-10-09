// max-skill-trees.ts
//
// A tree mastered outright — every skill at its highest rank, and the
// experience of the tree's top level so the points it spends were earned —
// for the admin `/loadout` command. Pure, like the rest of the skill rules.

import { skillTreeIds, type SkillTreeId } from "./SkillTreeId";
import type { PlayerSkills, SkillTreeProgress } from "./SkillTreeProgress";
import { getSkillTreeMaxLevel, listSkillsInTree } from "./skill-registry";
import { getExperienceForSkillLevel } from "./skill-levels";

/**
 * The tree at its maximum level with every skill learned to its highest
 * rank. Experience already earned past the top level's cost is kept.
 */
export function createMaxedSkillTreeProgress(
  tree_id: SkillTreeId,
  experience: number = 0,
): SkillTreeProgress {
  const ranks: SkillTreeProgress["ranks"] = {};
  for (const skill of listSkillsInTree(tree_id)) {
    ranks[skill.skill_id] = skill.max_rank;
  }
  return {
    experience: Math.max(
      experience,
      getExperienceForSkillLevel(getSkillTreeMaxLevel(tree_id)),
    ),
    ranks,
  };
}

/** Every tree maxed out ({@link createMaxedSkillTreeProgress}). */
export function maxAllSkillTrees(skills: PlayerSkills | null | undefined): PlayerSkills {
  const maxed: PlayerSkills = {};
  for (const tree_id of skillTreeIds) {
    maxed[tree_id] = createMaxedSkillTreeProgress(
      tree_id,
      skills?.[tree_id]?.experience ?? 0,
    );
  }
  return maxed;
}
