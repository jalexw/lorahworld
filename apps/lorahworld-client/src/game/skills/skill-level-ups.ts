// skill-level-ups.ts
//
// Which trees gained a level between two progress snapshots — what the
// level-up toast announces. Pure, so it is unit tested.

import {
  getSkillPointsAvailable,
  getSkillTreeLevel,
  getSkillTreeProgress,
  skillTreeIds,
  type PlayerSkills,
  type SkillTreeId,
} from "@lorahworld/common/SkillTrees";

export interface ISkillTreeLevelUp {
  tree_id: SkillTreeId;
  /** The level the tree reached. */
  level: number;
  /** Points now waiting to be spent in the tree. */
  points_available: number;
}

export function findSkillTreeLevelUps(
  previous: PlayerSkills,
  next: PlayerSkills,
): ISkillTreeLevelUp[] {
  const level_ups: ISkillTreeLevelUp[] = [];
  for (const tree_id of skillTreeIds) {
    const before = getSkillTreeProgress(previous, tree_id);
    const after = getSkillTreeProgress(next, tree_id);
    const level: number = getSkillTreeLevel(tree_id, after.experience);
    if (level > getSkillTreeLevel(tree_id, before.experience)) {
      level_ups.push({
        tree_id,
        level,
        points_available: getSkillPointsAvailable(tree_id, after),
      });
    }
  }
  return level_ups;
}

/** Unspent points across every tree (the HUD's "skill points" nudge). */
export function countUnspentSkillPoints(skills: PlayerSkills): number {
  return skillTreeIds.reduce(
    (total, tree_id) =>
      total + getSkillPointsAvailable(tree_id, getSkillTreeProgress(skills, tree_id)),
    0,
  );
}

/**
 * The tree the skills dialog should open on: the one already chosen if it
 * has points to spend, else the first tree that does, else the one already
 * chosen.
 */
export function pickSkillTreeToOpen(
  skills: PlayerSkills,
  current: SkillTreeId,
): SkillTreeId {
  const hasPoints = (tree_id: SkillTreeId): boolean =>
    getSkillPointsAvailable(tree_id, getSkillTreeProgress(skills, tree_id)) > 0;
  if (hasPoints(current)) {
    return current;
  }
  return skillTreeIds.find(hasPoints) ?? current;
}
