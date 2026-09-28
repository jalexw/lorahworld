import { describe, expect, test } from "bun:test";
import { getExperienceForSkillLevel } from "@lorahworld/common/SkillTrees";
import {
  countUnspentSkillPoints,
  findSkillTreeLevelUps,
  pickSkillTreeToOpen,
} from "./skill-level-ups";

describe("Skill tree level ups", () => {
  test("crossing a level boundary is a level up, with the points it leaves to spend", () => {
    expect(
      findSkillTreeLevelUps(
        { archery: { experience: getExperienceForSkillLevel(1), ranks: {} } },
        { archery: { experience: getExperienceForSkillLevel(3), ranks: { steady_draw: 1 } } },
      ),
    ).toEqual([{ tree_id: "archery", level: 3, points_available: 2 }]);
  });

  test("experience within a level, spending and resets are not level ups", () => {
    const at2 = { archery: { experience: getExperienceForSkillLevel(2), ranks: {} } };
    expect(
      findSkillTreeLevelUps(at2, {
        archery: { experience: getExperienceForSkillLevel(2) + 1, ranks: { steady_draw: 1 } },
      }),
    ).toEqual([]);
    expect(findSkillTreeLevelUps({}, {})).toEqual([]);
  });

  test("a first trained tree levels up from nothing", () => {
    expect(
      findSkillTreeLevelUps({}, { archery: { experience: 30, ranks: {} } }),
    ).toEqual([{ tree_id: "archery", level: 1, points_available: 1 }]);
  });

  test("unspent points add up across trees", () => {
    expect(countUnspentSkillPoints({})).toBe(0);
    expect(
      countUnspentSkillPoints({
        archery: { experience: getExperienceForSkillLevel(4), ranks: { steady_draw: 1 } },
      }),
    ).toBe(3);
  });
});

describe("pickSkillTreeToOpen", () => {
  test("opens on the tree with points, keeping the chosen one if it has some", () => {
    const skills = {
      stamina: { experience: getExperienceForSkillLevel(1), ranks: {} },
      archery: { experience: getExperienceForSkillLevel(1), ranks: {} },
    };
    expect(pickSkillTreeToOpen(skills, "fire_magic")).toBe("archery");
    expect(pickSkillTreeToOpen(skills, "stamina")).toBe("stamina");
    expect(pickSkillTreeToOpen({}, "wind_magic")).toBe("wind_magic");
  });
});
