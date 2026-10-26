import { describe, expect, test } from "bun:test";
import {
  CRAFTING_STATION_REACH,
  getCraftingRecipe,
  getCraftingStationDefinition,
  listCraftingRecipes,
  listCraftingStationDefinitions,
} from "@lorahworld/common/Crafting";
import { POTIONS, listPotionDefinitions } from "@lorahworld/common/Potions";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import { getSkillTreeDefinition } from "@lorahworld/common/SkillTrees";
import {
  buildCraftingRecipeWikiStats,
  buildCraftingStationWikiStats,
  craftingIngredientWikiLink,
  craftingRecipeWikiAnchorId,
  craftingRecipeWikiHref,
  craftingRecipeWikiLink,
  craftingStationWikiAnchorId,
  CRAFTING_WIKI_HREF,
  describeCraftingIngredient,
  describeCraftingRecipe,
  describeCraftingRecipeStation,
  listCraftingStationItems,
  materialGroupWikiAnchorId,
} from "./crafting-wiki-stats";
import {
  buildPotionWikiStats,
  describeBrewingExperience,
  findPotionRecipe,
  potionWikiAnchorId,
  potionWikiHref,
} from "./potion-wiki-stats";
import { buildItemWikiStats, describeItemUseAction } from "./item-wiki-stats";
import { describeTraining, skillTreeTrainingWikiLink } from "./skill-training-wiki-stats";
import { formatDistance, formatNumber, formatSeconds } from "./stat-formatting";
import type { WikiStat } from "./wiki-stat-list";

function statValue(stats: readonly WikiStat[], label: string): unknown {
  const stat = stats.find((candidate) => candidate.label === label);
  if (!stat) {
    throw new Error(`No stat labelled '${label}'!`);
  }
  return stat.value;
}

describe("crafting anchors", () => {
  test("recipes, stations, groups and potions have anchors on the crafting page", () => {
    expect(CRAFTING_WIKI_HREF).toBe("/docs/crafting");
    expect(craftingRecipeWikiAnchorId("tree_sticks")).toBe("recipe-tree-sticks");
    expect(craftingRecipeWikiHref("healing_potion")).toBe("/docs/crafting#recipe-healing-potion");
    expect(craftingStationWikiAnchorId("alchemy_table")).toBe("station-alchemy_table");
    expect(materialGroupWikiAnchorId("logs")).toBe("material-group-logs");
    expect(potionWikiAnchorId("water_breathing")).toBe("potion-water_breathing");
    expect(potionWikiHref("healing")).toBe("/docs/crafting#potion-healing");
  });

  test("every recipe has an anchor of its own", () => {
    const anchors = listCraftingRecipes().map((recipe) => craftingRecipeWikiAnchorId(recipe.recipe_id));
    expect(new Set(anchors).size).toBe(anchors.length);
  });
});

describe("recipe wiki stats", () => {
  test("a recipe reads as its output, ingredients and where it is made", () => {
    const sticks = getCraftingRecipe("tree_sticks");
    const stick = getItemTypeDefinition("tree_stick").display_name;
    expect(describeCraftingRecipe(sticks)).toBe(`${stick} ×${sticks.output.quantity}`);
    expect(describeCraftingRecipe(getCraftingRecipe("workbench"))).toBe("Workbench");
    expect(describeCraftingIngredient(sticks.ingredients[0]!)).toBe("1 × Any log");
    expect(describeCraftingRecipeStation(sticks)).toBe("By hand, anywhere");
    expect(describeCraftingRecipeStation(getCraftingRecipe("stone_axe"))).toBe("At a workbench");

    const stats = buildCraftingRecipeWikiStats(getCraftingRecipe("stone_axe"));
    expect(stats.map((stat) => stat.label)).toEqual(["Makes", "Uses", "Made"]);
    expect(statValue(stats, "Uses")).toBe("2 × Tree Stick, 3 × Stones");
    expect(stats.find((stat) => stat.label === "Made")?.hint).toContain(
      formatDistance(CRAFTING_STATION_REACH),
    );
  });

  test("a brew says what it trains", () => {
    const recipe = getCraftingRecipe("clarity_potion");
    const stats = buildCraftingRecipeWikiStats(recipe);
    expect(statValue(stats, "Trains")).toBe(
      `${getSkillTreeDefinition("alchemy").display_name}, ${formatNumber(recipe.training!.experience)} experience`,
    );
  });

  test("ingredients link to their item, or their group", () => {
    const healing = getCraftingRecipe("healing_potion");
    const links = healing.ingredients.map(craftingIngredientWikiLink);
    expect(links[0]!.href).toBe("/docs/items#item-glass_flask");
    expect(links.at(-1)!.href).toBe("/docs/crafting#material-group-red_flowers");
    expect(craftingRecipeWikiLink(healing).href).toBe("/docs/crafting#recipe-healing-potion");
    expect(craftingRecipeWikiLink(healing).icon_path).toBe(
      getItemTypeDefinition("healing_potion").icon_path,
    );
  });

  test("every recipe and station documents itself", () => {
    for (const recipe of listCraftingRecipes()) {
      expect(buildCraftingRecipeWikiStats(recipe).length).toBeGreaterThanOrEqual(3);
    }
    for (const station of listCraftingStationDefinitions()) {
      expect(listCraftingStationItems(station).length).toBeGreaterThan(0);
      expect(Number(statValue(buildCraftingStationWikiStats(station), "Recipes"))).toBeGreaterThan(0);
    }
    expect(listCraftingStationItems(getCraftingStationDefinition("workbench")).map((item) => item.item_type_id)).toEqual([
      "workbench",
    ]);
  });
});

describe("potion wiki stats", () => {
  test("a buff potion quotes the effect it lays, its strength and its length", () => {
    const swiftness = POTIONS.swiftness;
    const grant = swiftness.effects[0]!;
    const stats = buildPotionWikiStats("swiftness");
    expect(statValue(stats, "Lays")).toBe(
      `Haste +${Math.round(grant.magnitude! * 100)}% for ${formatSeconds(grant.duration_seconds)}`,
    );
    expect(stats.some((stat) => stat.label === "Never wasted")).toBe(false);
  });

  test("restoratives quote their healing and mana, and are never wasted", () => {
    const healing = buildPotionWikiStats("healing");
    expect(statValue(healing, "Restores")).toBe(`${formatNumber(POTIONS.healing.heal!.amount)} health`);
    expect(statValue(healing, "Over")).toBe(formatSeconds(POTIONS.healing.heal!.duration_seconds));
    expect(statValue(healing, "Never wasted")).toBeDefined();
    const mana = buildPotionWikiStats("mana");
    expect(statValue(mana, "Restores mana")).toBe(`${formatNumber(POTIONS.mana.restore_mana!)} mana`);
  });

  test("every potion is brewed by a recipe and documents itself as an item", () => {
    for (const potion of listPotionDefinitions()) {
      expect(findPotionRecipe(potion)?.station).toBe("alchemy_table");
      expect(statValue(buildPotionWikiStats(potion.potion_id), "Brewed from")).toBeDefined();
      const item = getItemTypeDefinition(potion.item_type_id);
      expect(describeItemUseAction(item.use_action)).toBe("Potion");
      expect(buildItemWikiStats(item).some((stat) => stat.label === "Brewed from")).toBe(true);
    }
  });
});

describe("brewing as training", () => {
  test("the alchemy tree is trained by brewing, quoted from the potion recipes", () => {
    const amounts = listCraftingRecipes().flatMap((recipe) =>
      recipe.category === "potions" && recipe.training ? [recipe.training.experience] : [],
    );
    expect(describeBrewingExperience()).toBe(
      `${formatNumber(Math.min(...amounts))}–${formatNumber(Math.max(...amounts))} per potion brewed`,
    );
    const alchemy = getSkillTreeDefinition("alchemy");
    expect(describeTraining(alchemy).value).toBe(describeBrewingExperience());
    expect(skillTreeTrainingWikiLink("alchemy")?.href).toBe("/docs/crafting#potions");
  });
});
