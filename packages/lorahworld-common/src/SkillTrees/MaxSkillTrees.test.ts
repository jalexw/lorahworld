import { describe, expect, test } from "bun:test";
import {
  createMaxedSkillTreeProgress,
  getExperienceForSkillLevel,
  getSkillPointsAvailable,
  getSkillPointsSpent,
  getSkillTreeLevel,
  getSkillTreeMaxLevel,
  listSkillsInTree,
  maxAllSkillTrees,
  skillTreeIds,
} from "./index";

describe("createMaxedSkillTreeProgress", () => {
  test.each([...skillTreeIds])(
    "%s reaches its top level with every skill at its highest rank",
    (tree_id) => {
      const progress = createMaxedSkillTreeProgress(tree_id);
      const maxLevel: number = getSkillTreeMaxLevel(tree_id);
      expect(progress.experience).toBe(getExperienceForSkillLevel(maxLevel));
      expect(getSkillTreeLevel(tree_id, progress.experience)).toBe(maxLevel);
      for (const skill of listSkillsInTree(tree_id)) {
        expect(progress.ranks[skill.skill_id]).toBe(skill.max_rank);
      }
      // Every point the tree grants is spent, none overspent
      expect(getSkillPointsSpent(tree_id, progress)).toBe(maxLevel);
      expect(getSkillPointsAvailable(tree_id, progress)).toBe(0);
    },
  );

  test("keeps experience earned past the top level's cost", () => {
    const beyond: number = getExperienceForSkillLevel(getSkillTreeMaxLevel("archery")) + 500;
    expect(createMaxedSkillTreeProgress("archery", beyond).experience).toBe(beyond);
  });
});

describe("maxAllSkillTrees", () => {
  test("maxes every tree, trained or not, keeping the experience already earned", () => {
    const beyond: number = getExperienceForSkillLevel(getSkillTreeMaxLevel("stamina")) + 40;
    const maxed = maxAllSkillTrees({
      archery: { experience: 10, ranks: {} },
      stamina: { experience: beyond, ranks: {} },
    });
    expect(Object.keys(maxed).sort()).toEqual([...skillTreeIds].sort());
    expect(maxed.archery).toEqual(createMaxedSkillTreeProgress("archery"));
    expect(maxed.stamina?.experience).toBe(beyond);
  });

  test("works on a character who never trained", () => {
    expect(maxAllSkillTrees(undefined)).toEqual(maxAllSkillTrees({}));
  });
});
