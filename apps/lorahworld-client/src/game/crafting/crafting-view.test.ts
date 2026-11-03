import { describe, expect, test } from "bun:test";
import { getCraftingRecipe, craftingCategoryIds } from "@lorahworld/common/Crafting";
import {
  createEmptyInventorySlots,
  createInventoryItem,
  type ItemTypeId,
} from "@lorahworld/common/Inventory";
import {
  buildCraftingCategoryViews,
  buildCraftingRecipeView,
  describeCraftRefusal,
  describeStationsInReach,
  pickCraftingCategory,
} from "./crafting-view";

function slotsWith(...stacks: [ItemTypeId, number][]) {
  const slots = createEmptyInventorySlots();
  stacks.forEach(([item_type_id, quantity], index) => {
    slots[index] = createInventoryItem(item_type_id, 0, quantity);
  });
  return slots;
}

describe("the crafting view", () => {
  test("a recipe shows what is carried against what it needs", () => {
    const view = buildCraftingRecipeView(
      getCraftingRecipe("stone_axe"),
      slotsWith(["tree_stick", 5], ["stones", 1]),
      ["workbench"],
    );
    expect(view.output_name).toBe("Stone Axe");
    expect(view.station).toEqual({
      station_id: "workbench",
      display_name: "Workbench",
      in_reach: true,
    });
    expect(view.ingredients.map((ingredient) => [ingredient.have, ingredient.need])).toEqual([
      [5, 2],
      [1, 3],
    ]);
    expect(view.ingredients[1]!.satisfied).toBeFalse();
    expect(view.max_crafts).toBe(0);
    expect(view.refusal).toBe("missing_ingredients");
    expect(view.status).toBe("Missing ingredients");
  });

  test("a group ingredient is labelled and counted as a group", () => {
    const view = buildCraftingRecipeView(
      getCraftingRecipe("workbench"),
      slotsWith(["birch_log", 3], ["pine_log", 6]),
      [],
    );
    expect(view.ingredients[0]!.label).toBe("Any log");
    expect(view.ingredients[0]!.have).toBe(9);
    expect(view.max_crafts).toBe(2);
    expect(view.refusal).toBeNull();
    expect(view.station).toBeNull();
  });

  test("a recipe out of its station's reach says where to stand", () => {
    const view = buildCraftingRecipeView(
      getCraftingRecipe("healing_potion"),
      slotsWith(["glass_flask", 1], ["berries", 2], ["rose", 1]),
      ["workbench"],
    );
    expect(view.refusal).toBe("needs_station");
    expect(view.status).toBe("Stand by an alchemy table");
    expect(view.is_brew).toBeTrue();
    expect(view.trains?.tree_name).toBe("Alchemy");
    expect(describeCraftRefusal("no_room", getCraftingRecipe("chest"))).toBe(
      "No room in your inventory",
    );
  });

  test("every category is listed, with its craftable count", () => {
    const views = buildCraftingCategoryViews(slotsWith(["wood_block", 4]), []);
    expect(views.map((view) => view.category)).toEqual([...craftingCategoryIds]);
    // Four logs make sticks or a workbench, both by hand
    expect(views.find((view) => view.category === "materials")!.craftable).toBe(1);
    expect(views.find((view) => view.category === "stations")!.craftable).toBe(1);
    expect(views.find((view) => view.category === "potions")!.craftable).toBe(0);
  });

  test("opening at a station lands on its recipes", () => {
    expect(pickCraftingCategory("alchemy_table", "tools")).toBe("potions");
    // The campfire opens on its cooking (the station's opens_on)
    expect(pickCraftingCategory("campfire", "tools")).toBe("cooking");
    expect(pickCraftingCategory("workbench", "potions")).toBe("tools");
    expect(pickCraftingCategory(null, "building")).toBe("building");
  });

  test("the stations near you are named", () => {
    expect(describeStationsInReach(["workbench", "alchemy_table"])).toBe(
      "Near you: a workbench and an alchemy table.",
    );
    expect(describeStationsInReach([])).toContain("hand-made recipes only");
  });
});
