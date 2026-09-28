import { describe, expect, test } from "bun:test";
import { z } from "zod";
import {
  SKILLS,
  SKILL_TREES,
  addSkillTreeExperience,
  checkSkillPointSpend,
  createEmptySkillTreeProgress,
  createPlayerSkillsSchema,
  formatSkillModifierValue,
  getExperienceForSkillLevel,
  getMobHitExperience,
  getSkillPointsAvailable,
  getSkillPointsSpent,
  getSkillTierPointRequirement,
  getSkillTreeLevel,
  getSkillTreeLevelProgress,
  getSkillTreeMaxLevel,
  getSkillTreeTierCount,
  listSkillsInTree,
  resetSkillTreeRanks,
  skillIds,
  skillModifierIds,
  skillTreeIds,
  spendSkillPoint,
  sumSkillModifiers,
  SKILL_MODIFIERS,
  type SkillTreeProgress,
  isAbilitySkill,
  isPassiveSkill,
  listAbilitySkillsInTree,
  listSkillTreesInCategory,
  skillTreeCategoryIds,
  SKILL_TREE_CATEGORY_NAMES,
  getHealingExperience,
  getSprintExperience,
  SKILL_EXPERIENCE_PER_HEALING,
  SPRINT_EXPERIENCE_PER_SECOND,
} from "./index";
import { getSpellDefinition } from "@/Combat/Spell";
import { getMeleeStrikeDefinition } from "@/Combat/MeleeStrike";
import { listItemTypeDefinitions } from "@/Inventory/item-type-registry";

/** Progress with enough experience for `level`, and the given ranks. */
function progressAt(
  level: number,
  ranks: SkillTreeProgress["ranks"] = {},
): SkillTreeProgress {
  return { experience: getExperienceForSkillLevel(level), ranks };
}

describe("Skill tree registry", () => {
  test("every tree and skill is keyed by its own id", () => {
    for (const tree_id of skillTreeIds) {
      expect(SKILL_TREES[tree_id].tree_id).toBe(tree_id);
      expect(SKILL_TREES[tree_id].tier_point_requirements[0]).toBe(0);
    }
    for (const skill_id of skillIds) {
      const skill = SKILLS[skill_id];
      expect(skill.skill_id).toBe(skill_id);
      expect(skill.display_name.length).toBeGreaterThan(0);
      expect(skill.description.length).toBeGreaterThan(0);
      expect(skill.max_rank).toBeGreaterThanOrEqual(1);
      if (isPassiveSkill(skill)) {
        expect(skillModifierIds).toContain(skill.effect.modifier);
        expect(skill.effect.per_rank).toBeGreaterThan(0);
      } else {
        // An ability is learned with one point, then bound to a weapon
        expect(skill.max_rank).toBe(1);
      }
    }
  });

  test("every tree is filed under a category, and the categories cover every tree", () => {
    const filed = skillTreeCategoryIds.flatMap((category) =>
      listSkillTreesInCategory(category).map((tree) => tree.tree_id),
    );
    expect([...filed].sort()).toEqual([...skillTreeIds].sort());
    for (const category of skillTreeCategoryIds) {
      expect(SKILL_TREE_CATEGORY_NAMES[category].length).toBeGreaterThan(0);
    }
  });

  test("every tree has skills, and the ability trees have a weapon to bind them to", () => {
    for (const tree_id of skillTreeIds) {
      expect(listSkillsInTree(tree_id).length).toBeGreaterThan(0);
      const abilities = listAbilitySkillsInTree(tree_id);
      if (abilities.length === 0) {
        continue;
      }
      const weapons = listItemTypeDefinitions().filter(
        (item) => item.ability_slots?.tree_id === tree_id,
      );
      expect(weapons.length).toBeGreaterThan(0);
    }
  });

  test("an ability skill's ability is one its tree's weapons can make", () => {
    for (const skill_id of skillIds) {
      const skill = SKILLS[skill_id];
      if (!isAbilitySkill(skill)) {
        continue;
      }
      if (skill.ability.kind === "spell") {
        expect(getSpellDefinition(skill.ability.spell_id).skill_tree_id).toBe(skill.tree_id);
      } else {
        expect(getMeleeStrikeDefinition(skill.ability.strike_id).skill_tree_id).toBe(
          skill.tree_id,
        );
      }
    }
  });

  test("every skill fits its tree's grid, one skill per cell", () => {
    for (const tree_id of skillTreeIds) {
      const tree = SKILL_TREES[tree_id];
      const cells = new Set<string>();
      for (const skill of listSkillsInTree(tree_id)) {
        expect(skill.column).toBeGreaterThanOrEqual(0);
        expect(skill.column).toBeLessThan(tree.column_count);
        expect(skill.tier).toBeGreaterThanOrEqual(1);
        expect(skill.tier).toBeLessThanOrEqual(tree.tier_point_requirements.length);
        const cell = `${skill.tier}:${skill.column}`;
        expect(cells.has(cell)).toBeFalse();
        cells.add(cell);
      }
      expect(getSkillTreeTierCount(tree_id)).toBe(tree.tier_point_requirements.length);
    }
  });

  test("prerequisites are skills of the same tree on an earlier row, at a reachable rank", () => {
    for (const skill_id of skillIds) {
      const skill = SKILLS[skill_id];
      for (const requirement of skill.requires) {
        const required = SKILLS[requirement.skill_id];
        expect(required.tree_id).toBe(skill.tree_id);
        expect(required.tier).toBeLessThan(skill.tier);
        expect(requirement.rank).toBeGreaterThanOrEqual(1);
        expect(requirement.rank).toBeLessThanOrEqual(required.max_rank);
      }
    }
  });

  test("every row can be reached with the ranks of the rows above it", () => {
    for (const tree_id of skillTreeIds) {
      const skills = listSkillsInTree(tree_id);
      for (const skill of skills) {
        const above = skills
          .filter((other) => other.tier < skill.tier)
          .reduce((total, other) => total + other.max_rank, 0);
        expect(getSkillTierPointRequirement(skill)).toBeLessThanOrEqual(above);
      }
    }
  });

  test("the tree's maximum level buys every rank", () => {
    for (const tree_id of skillTreeIds) {
      expect(getSkillTreeMaxLevel(tree_id)).toBe(
        listSkillsInTree(tree_id).reduce((total, skill) => total + skill.max_rank, 0),
      );
    }
  });

  test("every modifier has a display definition", () => {
    for (const modifier_id of skillModifierIds) {
      expect(SKILL_MODIFIERS[modifier_id].modifier_id).toBe(modifier_id);
    }
    expect(formatSkillModifierValue("bow_draw_speed", 0.3)).toBe("-30%");
    expect(formatSkillModifierValue("arrow_damage", 0.2)).toBe("+20%");
    expect(formatSkillModifierValue("arrow_save_chance", 0.4)).toBe("40%");
    expect(formatSkillModifierValue("volley_arrows", 2)).toBe("+2");
  });
});

describe("Skill progress schema", () => {
  const schema = createPlayerSkillsSchema(z);

  test("accepts progress in a known tree", () => {
    expect(
      schema.safeParse({
        archery: { experience: 120, ranks: { steady_draw: 2, volley: 1 } },
      }).success,
    ).toBeTrue();
    expect(schema.safeParse({}).success).toBeTrue();
  });

  test("rejects unknown trees and skills, negative experience and zero ranks", () => {
    expect(schema.safeParse({ cooking: { experience: 0, ranks: {} } }).success).toBeFalse();
    expect(
      schema.safeParse({ archery: { experience: 0, ranks: { juggling: 1 } } }).success,
    ).toBeFalse();
    expect(schema.safeParse({ archery: { experience: -1, ranks: {} } }).success).toBeFalse();
    expect(
      schema.safeParse({ archery: { experience: 0, ranks: { steady_draw: 0 } } }).success,
    ).toBeFalse();
  });
});

describe("Skill tree levels", () => {
  test("each level costs one step more than the last", () => {
    expect(getExperienceForSkillLevel(0)).toBe(0);
    expect(getExperienceForSkillLevel(1)).toBe(25);
    expect(getExperienceForSkillLevel(2)).toBe(75);
    expect(getExperienceForSkillLevel(3)).toBe(150);
  });

  test("the level follows the experience and stops at the tree's maximum", () => {
    expect(getSkillTreeLevel("archery", 0)).toBe(0);
    expect(getSkillTreeLevel("archery", 24.9)).toBe(0);
    expect(getSkillTreeLevel("archery", 25)).toBe(1);
    expect(getSkillTreeLevel("archery", 149)).toBe(2);
    expect(getSkillTreeLevel("archery", 1e9)).toBe(getSkillTreeMaxLevel("archery"));
  });

  test("the level progress measures the way to the next level", () => {
    const progress = getSkillTreeLevelProgress("archery", 100);
    expect(progress.level).toBe(2);
    expect(progress.experience_into_level).toBe(25);
    expect(progress.experience_for_next_level).toBe(75);
    expect(progress.fraction).toBeCloseTo(1 / 3);
    const maxed = getSkillTreeLevelProgress("archery", 1e9);
    expect(maxed.fraction).toBe(1);
    expect(maxed.experience_for_next_level).toBe(0);
  });
});

describe("Spending skill points", () => {
  test("a level is a point to spend", () => {
    expect(getSkillPointsAvailable("archery", progressAt(0))).toBe(0);
    expect(getSkillPointsAvailable("archery", progressAt(2))).toBe(2);
    expect(
      getSkillPointsAvailable("archery", progressAt(2, { steady_draw: 1 })),
    ).toBe(1);
  });

  test("a point goes into an unlocked skill", () => {
    const next = spendSkillPoint("archery", progressAt(1), "steady_draw");
    expect(next).not.toBeNull();
    expect(next!.ranks.steady_draw).toBe(1);
    expect(getSkillPointsSpent("archery", next!)).toBe(1);
  });

  test("no points, no skill", () => {
    expect(checkSkillPointSpend("archery", progressAt(0), "steady_draw")).toEqual({
      ok: false,
      reason: "no_points",
    });
    expect(spendSkillPoint("archery", progressAt(0), "steady_draw")).toBeNull();
  });

  test("a skill stops at its highest rank", () => {
    expect(
      checkSkillPointSpend("archery", progressAt(5, { volley: 1 }), "volley"),
    ).toEqual({ ok: false, reason: "max_rank" });
  });

  test("a row stays locked until enough points are spent in the tree", () => {
    // Row 2 needs 3 points spent; one point in the prerequisite is not enough
    expect(
      checkSkillPointSpend("archery", progressAt(5, { steady_draw: 1 }), "far_shot"),
    ).toEqual({ ok: false, reason: "tier_locked" });
    expect(
      checkSkillPointSpend(
        "archery",
        progressAt(5, { steady_draw: 1, honed_arrowheads: 2 }),
        "far_shot",
      ),
    ).toEqual({ ok: true });
  });

  test("a skill waits for its prerequisite", () => {
    // Three points spent, but none in Steady Draw
    expect(
      checkSkillPointSpend("archery", progressAt(5, { honed_arrowheads: 3 }), "far_shot"),
    ).toEqual({ ok: false, reason: "requires_skill" });
  });

  test("resetting takes back every point and keeps the experience", () => {
    const progress = progressAt(4, { steady_draw: 3, far_shot: 1 });
    const reset = resetSkillTreeRanks(progress);
    expect(reset.ranks).toEqual({});
    expect(reset.experience).toBe(progress.experience);
    expect(getSkillPointsAvailable("archery", reset)).toBe(4);
  });
});

describe("Skill experience", () => {
  test("a hit is worth its damage, a kill half the mob's health more", () => {
    expect(getMobHitExperience({ damage_dealt: 12, killed: false, mob_max_health: 30 })).toBe(12);
    expect(getMobHitExperience({ damage_dealt: 12, killed: true, mob_max_health: 30 })).toBe(27);
    expect(getMobHitExperience({ damage_dealt: -5, killed: false, mob_max_health: 30 })).toBe(0);
  });

  test("experience adds to one tree without touching the input", () => {
    const before = { archery: { experience: 10, ranks: { steady_draw: 1 } } };
    const after = addSkillTreeExperience(before, "archery", 15);
    expect(after.archery).toEqual({ experience: 25, ranks: { steady_draw: 1 } });
    expect(before.archery.experience).toBe(10);
    expect(addSkillTreeExperience({}, "archery", 5).archery).toEqual({
      ...createEmptySkillTreeProgress(),
      experience: 5,
    });
  });
});

describe("Skill modifiers", () => {
  test("nothing learned adds up to nothing", () => {
    const totals = sumSkillModifiers(null);
    for (const modifier_id of skillModifierIds) {
      expect(totals[modifier_id]).toBe(0);
    }
  });

  test("ranks multiply their skill's per-rank effect", () => {
    const totals = sumSkillModifiers({
      archery: progressAt(15, { steady_draw: 3, volley: 1, fletchers_thrift: 2 }),
    });
    expect(totals.bow_draw_speed).toBeCloseTo(0.3);
    expect(totals.volley_arrows).toBe(2);
    expect(totals.arrow_save_chance).toBeCloseTo(0.4);
    expect(totals.arrow_damage).toBe(0);
  });

  test("ability skills add no modifier", () => {
    const totals = sumSkillModifiers({
      fire_magic: progressAt(10, { kindling: 1, ember_volley: 1 }),
    });
    expect(totals.spell_damage).toBeCloseTo(0.08);
    for (const modifier_id of skillModifierIds.filter((id) => id !== "spell_damage")) {
      expect(totals[modifier_id]).toBe(0);
    }
  });

  test("one tree's sum leaves out every other tree's ranks", () => {
    const skills = {
      fire_magic: progressAt(10, { kindling: 3 }),
      water_magic: progressAt(10, { tidecaller: 1 }),
      stamina: progressAt(10, { vigor: 2 }),
    };
    expect(sumSkillModifiers(skills, "fire_magic").spell_damage).toBeCloseTo(0.24);
    expect(sumSkillModifiers(skills, "water_magic").spell_damage).toBeCloseTo(0.08);
    expect(sumSkillModifiers(skills, "water_magic").max_health).toBe(0);
    // Every tree at once: the character-wide view
    expect(sumSkillModifiers(skills).max_health).toBeCloseTo(0.1);
    expect(sumSkillModifiers(skills).spell_damage).toBeCloseTo(0.32);
  });
});

describe("Healing and sprinting experience", () => {
  test("healing is worth what was restored, never less than nothing", () => {
    expect(getHealingExperience(12)).toBe(12 * SKILL_EXPERIENCE_PER_HEALING);
    expect(getHealingExperience(-5)).toBe(0);
  });

  test("sprinting is worth its seconds", () => {
    expect(getSprintExperience(3)).toBe(3 * SPRINT_EXPERIENCE_PER_SECOND);
    expect(getSprintExperience(0)).toBe(0);
  });
});
