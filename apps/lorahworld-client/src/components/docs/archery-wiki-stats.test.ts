import { describe, expect, test } from "bun:test";
import { BOWS } from "@lorahworld/common/Archery";
import { getMobTypeDefinition } from "@lorahworld/common/Combat";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import { SKILLS, getSkillTreeMaxLevel } from "@lorahworld/common/SkillTrees";
import { buildBowWikiStats } from "./bow-wiki-stats";
import { buildItemWikiStats, describeItemUseAction } from "./item-wiki-stats";
import {
  describeItemDrop,
  describeMobLoot,
  listMobsDroppingItem,
} from "./mob-loot-wiki-stats";
import { buildSkillWikiStats, describeSkillTreeLevels } from "./skill-wiki-stats";

describe("Archery on the wiki", () => {
  test("a bow's page quotes its registry numbers", () => {
    const stats = buildBowWikiStats("longbow");
    const value = (label: string) => stats.find((stat) => stat.label === label)?.value;
    expect(value("Draw time")).toBe(`${BOWS.longbow.draw_seconds}s`);
    expect(value("Damage at full draw")).toBe(String(BOWS.longbow.damage));
    expect(value("Ammunition")).toBe("Arrow");
    expect(describeItemUseAction(getItemTypeDefinition("longbow").use_action)).toBe("Bow");
  });

  test("the arrow's page says who carries it", () => {
    const stats = buildItemWikiStats(getItemTypeDefinition("arrow"));
    const carried = stats.find((stat) => stat.label === "Carried by");
    expect(carried?.value).toMatch(/^Goblin \(2–5, 75% chance\), Skeleton \(1–3, 50% chance\)$/);
    expect(listMobsDroppingItem("longbow").map(({ mob }) => mob.mob_type_id)).toEqual(["goblin"]);
  });

  test("a mob's loot is listed, and a mob without loot has no row", () => {
    expect(describeMobLoot(getMobTypeDefinition("goblin"))?.value).toBe(
      "Arrow (2–5, 75% chance), Hunting Bow (8% chance), Longbow (2% chance), Iron Sword (5% chance), Iron Battleaxe (3% chance), Hoe (12% chance), Wheat Seeds (1–3, 30% chance), Torch (1–3, 35% chance)",
    );
    expect(describeMobLoot(getMobTypeDefinition("slime"))).toBeNull();
    expect(describeItemDrop("Stick", { item_type_id: "tree_stick", chance: 1 })).toBe("Stick");
  });

  test("the skills page quotes the tree's cap and each skill's effect", () => {
    expect(
      describeSkillTreeLevels("archery").find((stat) => stat.label === "Levels")?.value,
    ).toBe(String(getSkillTreeMaxLevel("archery")));
    const volley = buildSkillWikiStats(SKILLS.volley);
    expect(volley.find((stat) => stat.label === "Requires")?.value).toBe("Deadeye 1");
    expect(buildSkillWikiStats(SKILLS.steady_draw).find((stat) => stat.label === "Bow draw time")?.value).toBe(
      "-10% per rank",
    );
  });
});
