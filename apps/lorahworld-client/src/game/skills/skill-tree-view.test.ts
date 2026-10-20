import { describe, expect, test } from "bun:test";
import { getExperienceForSkillLevel } from "@lorahworld/common/SkillTrees";
import { buildSkillTreeView, getSkillNodeCenter } from "./skill-tree-view";

function progressAt(level: number, ranks: Record<string, number> = {}) {
  return { experience: getExperienceForSkillLevel(level), ranks };
}

describe("Skill tree view", () => {
  test("an untrained tree: level 0, the top row waiting on points, the rest locked", () => {
    const view = buildSkillTreeView("archery", progressAt(0));
    expect(view.level.level).toBe(0);
    expect(view.points_available).toBe(0);
    const steady = view.nodes.find((node) => node.skill.skill_id === "steady_draw")!;
    expect(steady.state).toBe("needs_points");
    expect(steady.current_effect).toBeNull();
    expect(steady.next_effect).toBe("-10%");
    const farShot = view.nodes.find((node) => node.skill.skill_id === "far_shot")!;
    expect(farShot.state).toBe("locked");
    expect(farShot.lock_reason).toBe("Needs 3 points spent in Archery");
  });

  test("points to spend make the unlocked skills learnable", () => {
    const view = buildSkillTreeView("archery", progressAt(2, { steady_draw: 1 }));
    expect(view.points_available).toBe(1);
    const steady = view.nodes.find((node) => node.skill.skill_id === "steady_draw")!;
    expect(steady.state).toBe("learnable");
    expect(steady.current_effect).toBe("Bow draw time -10%");
    expect(steady.next_effect).toBe("-20%");
  });

  test("a met row with an unmet prerequisite names the prerequisite", () => {
    const view = buildSkillTreeView("archery", progressAt(5, { honed_arrowheads: 3 }));
    const farShot = view.nodes.find((node) => node.skill.skill_id === "far_shot")!;
    expect(farShot.state).toBe("locked");
    expect(farShot.lock_reason).toBe("Needs Steady Draw 1");
    const deadeye = view.nodes.find((node) => node.skill.skill_id === "deadeye")!;
    expect(deadeye.state).toBe("learnable");
  });

  test("a maxed skill says so and has no next rank", () => {
    const view = buildSkillTreeView("archery", progressAt(3, { steady_draw: 3 }));
    const steady = view.nodes.find((node) => node.skill.skill_id === "steady_draw")!;
    expect(steady.state).toBe("maxed");
    expect(steady.next_effect).toBeNull();
    expect(steady.current_effect).toBe("Bow draw time -30%");
  });

  test("branches run from each prerequisite and light up once met", () => {
    const view = buildSkillTreeView("archery", progressAt(3, { steady_draw: 1 }));
    expect(view.edges).toContainEqual({ from: "steady_draw", to: "far_shot", met: true });
    expect(view.edges).toContainEqual({ from: "honed_arrowheads", to: "deadeye", met: false });
  });

  test("an ability node says what it teaches and, once learned, where it goes", () => {
    const view = buildSkillTreeView("fire_magic", progressAt(4, { kindling: 3 }));
    const volley = view.nodes.find((node) => node.skill.skill_id === "ember_volley")!;
    expect(volley.state).toBe("learnable");
    expect(volley.ability?.display_name).toBe("Ember Volley");
    expect(volley.ability?.icon_path).toBe("/spells/ember_volley.png");
    expect(volley.ability?.weapons).toBe("a Fire Staff or an Ember Wand");
    expect(volley.next_effect).toBeNull();
    expect(volley.current_effect).toBeNull();

    const learned = buildSkillTreeView(
      "fire_magic",
      progressAt(4, { kindling: 3, ember_volley: 1 }),
    ).nodes.find((node) => node.skill.skill_id === "ember_volley")!;
    expect(learned.state).toBe("maxed");
    expect(learned.current_effect).toBe(
      "Learned — bind it to a Fire Staff or an Ember Wand in your inventory (I)",
    );
    // A passive has no ability to show
    expect(view.nodes.find((node) => node.skill.skill_id === "kindling")!.ability).toBeNull();
  });

  test("a grimoire spell is locked until its book is carried, and says where books are found", () => {
    const ranks = { kindling: 3, smoldering_focus: 3, ember_volley: 1, meteor: 1, quickfire: 1 };
    const without = buildSkillTreeView("fire_magic", progressAt(12, ranks));
    const hellfire = without.nodes.find((node) => node.skill.skill_id === "hellfire")!;
    expect(hellfire.state).toBe("locked");
    expect(hellfire.grimoire).toMatchObject({
      item_type_id: "grimoire_hellfire",
      display_name: "Grimoire of Hellfire",
      carried: false,
    });
    expect(hellfire.lock_reason).toContain("Needs the Grimoire of Hellfire in your inventory");
    expect(hellfire.lock_reason).toContain("dungeons");

    const withBook = buildSkillTreeView("fire_magic", progressAt(12, ranks), {
      hasItem: (item_type_id) => item_type_id === "grimoire_hellfire",
    }).nodes.find((node) => node.skill.skill_id === "hellfire")!;
    expect(withBook.state).toBe("learnable");
    expect(withBook.grimoire?.carried).toBe(true);
    expect(withBook.lock_reason).toBeNull();
    // Every other skill has no book
    expect(without.nodes.find((node) => node.skill.skill_id === "meteor")!.grimoire).toBeNull();
  });

  test("node centres sit in the middle of their grid cell", () => {
    expect(getSkillNodeCenter({ tier: 1, column: 0 }, 3, 3)).toEqual({ x: 1 / 6, y: 1 / 6 });
    expect(getSkillNodeCenter({ tier: 3, column: 2 }, 3, 3)).toEqual({ x: 5 / 6, y: 5 / 6 });
  });
});
