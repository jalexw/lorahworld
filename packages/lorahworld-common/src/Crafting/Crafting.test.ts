import { describe, expect, test } from "bun:test";
import { z } from "zod";
import {
  CRAFTING_MATERIAL_GROUPS,
  CRAFTING_RECIPES,
  CRAFTING_STATIONS,
  CRAFTING_STATION_REACH,
  MAX_CRAFT_COUNT,
  checkCraftRecipe,
  countIngredientInSlots,
  craftRecipe,
  craftingMaterialGroupIds,
  craftingRecipeIds,
  craftingStationIds,
  findCraftingStationForBlockType,
  findCraftingStationsInReach,
  getCraftingRecipe,
  getIngredientItemTypeIds,
  getMaxCraftCount,
  isCellWithinCraftingReach,
  listCraftingRecipes,
  listRecipesMaking,
  listRecipesUsing,
  takeIngredientFromSlots,
} from "./index";
import { BLOCK_TYPE_DEFINITIONS, type BlockType } from "@/Blocks/BlockType";
import type { BlockCellPosition } from "@/Blocks/Block";
import { getItemTypeDefinition, isItemTypeId } from "@/Inventory";
import { createInventoryItem } from "@/Inventory/createInventoryItem";
import {
  countItemsOfType,
  createEmptyInventorySlots,
  type InventorySlots,
} from "@/Inventory/inventory-slots";
import { INVENTORY_CAPACITY } from "@/Inventory/InventoryCapacity";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import { listPotionDefinitions } from "@/Potions/potion-registry";
import { isSkillTreeId } from "@/SkillTrees/SkillTreeId";
import { createCraftItemRequestSchema } from "@/SocketEvents/CraftItemRequest";

/** Slots holding the given stacks from the first slot on. */
function slotsWith(...stacks: [ItemTypeId, number][]): InventorySlots {
  const slots = createEmptyInventorySlots();
  stacks.forEach(([item_type_id, quantity], index) => {
    slots[index] = createInventoryItem(item_type_id, 0, quantity);
  });
  return slots;
}

describe("the crafting registries", () => {
  test("every recipe, station and group is keyed by its own id", () => {
    for (const recipe_id of craftingRecipeIds) {
      expect(CRAFTING_RECIPES[recipe_id].recipe_id).toBe(recipe_id);
    }
    for (const station_id of craftingStationIds) {
      expect(CRAFTING_STATIONS[station_id].station_id).toBe(station_id);
    }
    for (const group_id of craftingMaterialGroupIds) {
      expect(CRAFTING_MATERIAL_GROUPS[group_id].group_id).toBe(group_id);
    }
  });

  test("every station is a block that is only that station", () => {
    for (const station of Object.values(CRAFTING_STATIONS)) {
      expect(station.block_types.length).toBeGreaterThan(0);
      for (const block_type of station.block_types) {
        expect(BLOCK_TYPE_DEFINITIONS[block_type]).toBeDefined();
        expect(findCraftingStationForBlockType(block_type)).toBe(station.station_id);
      }
    }
    expect(findCraftingStationForBlockType("DIRT")).toBeNull();
  });

  test("ingredients and outputs are real items, in sensible amounts", () => {
    for (const recipe of listCraftingRecipes()) {
      expect(isItemTypeId(recipe.output.item_type_id)).toBe(true);
      expect(recipe.output.quantity).toBeGreaterThan(0);
      expect(recipe.output.quantity).toBeLessThanOrEqual(
        getItemTypeDefinition(recipe.output.item_type_id).max_stack_size,
      );
      expect(recipe.ingredients.length).toBeGreaterThan(0);
      for (const ingredient of recipe.ingredients) {
        expect(ingredient.quantity).toBeGreaterThan(0);
        for (const item_type_id of getIngredientItemTypeIds(ingredient)) {
          expect(isItemTypeId(item_type_id)).toBe(true);
          // Ingredients are resources: nothing dyed or taught is used up
          const definition = getItemTypeDefinition(item_type_id);
          expect(definition.wearable).toBeUndefined();
          expect(definition.ability_slots).toBeUndefined();
        }
      }
      if (recipe.training) {
        expect(isSkillTreeId(recipe.training.tree_id)).toBe(true);
        expect(recipe.training.experience).toBeGreaterThan(0);
      }
    }
  });

  test("no two ingredients of a recipe accept the same item, nor does it use what it makes", () => {
    for (const recipe of listCraftingRecipes()) {
      const seen = new Set<ItemTypeId>();
      for (const ingredient of recipe.ingredients) {
        for (const item_type_id of getIngredientItemTypeIds(ingredient)) {
          expect(seen.has(item_type_id)).toBe(false);
          seen.add(item_type_id);
        }
      }
      expect(seen.has(recipe.output.item_type_id)).toBe(false);
    }
  });

  test("every potion is brewed at an alchemy table, training alchemy", () => {
    for (const potion of listPotionDefinitions()) {
      const recipes = listRecipesMaking(potion.item_type_id);
      expect(recipes.length).toBeGreaterThanOrEqual(1);
      for (const recipe of recipes) {
        expect(recipe.station).toBe("alchemy_table");
        expect(recipe.training?.tree_id).toBe("alchemy");
      }
    }
    // Water breathing has a second brew, from a pufferfish
    expect(listRecipesMaking("water_breathing_potion").map((recipe) => recipe.recipe_id).sort()).toEqual([
      "pufferfish_water_breathing_potion",
      "water_breathing_potion",
    ]);
  });

  test("the stations can be made from the world: the workbench by hand, then the rest", () => {
    expect(getCraftingRecipe("workbench").station).toBeNull();
    for (const station_id of craftingStationIds) {
      // The campfire is laid by hand; the others come from a recipe each
      const block_type: BlockType = CRAFTING_STATIONS[station_id].block_types[0]!;
      const made = listCraftingRecipes().some((recipe) => {
        const use_action = getItemTypeDefinition(recipe.output.item_type_id).use_action;
        return use_action?.kind === "place_block" && use_action.block_type === block_type;
      });
      expect(made).toBe(true);
    }
  });

  test("the lookups find what makes an item and what it goes into", () => {
    expect(listRecipesMaking("tree_stick").map((recipe) => recipe.recipe_id)).toEqual([
      "tree_sticks",
      "woodpile_sticks",
    ]);
    // A birch log is "any log"
    expect(listRecipesUsing("birch_log").map((recipe) => recipe.recipe_id)).toContain("workbench");
    expect(listRecipesUsing("glass_flask").map((recipe) => recipe.recipe_id)).toContain(
      "healing_potion",
    );
  });

  test("the wire schema takes known recipes and counts within bounds", () => {
    const schema = createCraftItemRequestSchema(z);
    const request = {
      type: "craftItem",
      uid: "11111111-1111-4111-8111-111111111111",
      recipe_id: "workbench",
      count: 1,
      timestamp: 0,
    };
    expect(schema.safeParse(request).success).toBe(true);
    expect(schema.safeParse({ ...request, recipe_id: "nonsense" }).success).toBe(false);
    expect(schema.safeParse({ ...request, count: 0 }).success).toBe(false);
    expect(schema.safeParse({ ...request, count: MAX_CRAFT_COUNT + 1 }).success).toBe(false);
  });
});

describe("ingredients", () => {
  test("a group counts any of its items, in any mix", () => {
    const slots = slotsWith(["birch_log", 2], ["pine_log", 3], ["dirt_block", 5]);
    expect(countIngredientInSlots(slots, { group_id: "logs", quantity: 1 })).toBe(5);
    expect(countIngredientInSlots(slots, { item_type_id: "pine_log", quantity: 1 })).toBe(3);
  });

  test("taking draws on the last slots first and refuses when short", () => {
    const slots = slotsWith(["birch_log", 2], ["pine_log", 3]);
    const taken = takeIngredientFromSlots(slots, { group_id: "logs", quantity: 1 }, 4)!;
    // The pine logs (slot 1) go first, then one birch log from slot 0
    expect(taken[1]).toBeNull();
    expect(taken[0]?.quantity).toBe(1);
    expect(takeIngredientFromSlots(slots, { group_id: "logs", quantity: 1 }, 6)).toBeNull();
    // The input is untouched
    expect(slots[1]?.quantity).toBe(3);
  });
});

describe("crafting a recipe", () => {
  const workbench = getCraftingRecipe("workbench");
  const stone_axe = getCraftingRecipe("stone_axe");

  test("a hand recipe takes its ingredients and stores its output", () => {
    const result = craftRecipe(slotsWith(["wood_block", 5]), workbench, 1, { stations: [] });
    expect(result.crafted).toBe(1);
    expect(result.refusal).toBeNull();
    expect(countItemsOfType(result.slots, "wood_block")).toBe(1);
    expect(countItemsOfType(result.slots, "workbench")).toBe(1);
  });

  test("a station recipe needs its station in reach", () => {
    const slots = slotsWith(["tree_stick", 2], ["stones", 3]);
    expect(checkCraftRecipe(slots, stone_axe, [])).toBe("needs_station");
    expect(checkCraftRecipe(slots, stone_axe, ["workbench"])).toBeNull();
    const result = craftRecipe(slots, stone_axe, 1, { stations: ["workbench"] });
    expect(countItemsOfType(result.slots, "stone_axe")).toBe(1);
    expect(countItemsOfType(result.slots, "stones")).toBe(0);
  });

  test("crafting several stops when the ingredients run out", () => {
    const result = craftRecipe(slotsWith(["wood_block", 9]), workbench, 5, { stations: [] });
    expect(result.crafted).toBe(2);
    expect(result.refusal).toBe("missing_ingredients");
    expect(getMaxCraftCount(slotsWith(["wood_block", 9]), workbench, [])).toBe(2);
    expect(checkCraftRecipe(slotsWith(["wood_block", 3]), workbench, [])).toBe(
      "missing_ingredients",
    );
  });

  test("an output with no room is not made, and nothing is taken", () => {
    // Every slot full of a different stack, the logs' among them
    const slots = createEmptyInventorySlots();
    for (let index = 0; index < INVENTORY_CAPACITY; index++) {
      slots[index] = createInventoryItem("dirt_block", 0, 64);
    }
    slots[0] = createInventoryItem("wood_block", 0, 64);
    const result = craftRecipe(slots, workbench, 1, { stations: [] });
    expect(result.crafted).toBe(0);
    expect(result.refusal).toBe("no_room");
    expect(result.slots[0]?.quantity).toBe(64);
    // Using up a whole stack frees its slot for the output
    slots[0] = createInventoryItem("wood_block", 0, 4);
    expect(craftRecipe(slots, workbench, 1, { stations: [] }).crafted).toBe(1);
  });

  test("a brew fills an extra flask on its chance, when it fits", () => {
    const healing = getCraftingRecipe("healing_potion");
    const slots = slotsWith(["glass_flask", 2], ["berries", 4], ["rose", 1], ["poppy", 1]);
    const lucky = craftRecipe(slots, healing, 2, {
      stations: ["alchemy_table"],
      extra_output_chance: 0.5,
      random: () => 0.1,
    });
    expect(lucky.crafted).toBe(2);
    expect(lucky.extra).toBe(2);
    expect(countItemsOfType(lucky.slots, "healing_potion")).toBe(4);
    const unlucky = craftRecipe(slots, healing, 2, {
      stations: ["alchemy_table"],
      extra_output_chance: 0.5,
      random: () => 0.9,
    });
    expect(unlucky.extra).toBe(0);
    expect(countItemsOfType(unlucky.slots, "healing_potion")).toBe(2);
  });

  test("counts are capped", () => {
    const sticks = getCraftingRecipe("tree_sticks");
    const slots = slotsWith(["wood_block", 64], ["birch_log", 64]);
    expect(craftRecipe(slots, sticks, 1000, { stations: [] }).crafted).toBe(MAX_CRAFT_COUNT);
  });
});

describe("crafting reach", () => {
  /** A world with one workbench at `cell`. */
  function lookupWith(cell: BlockCellPosition, block_type: BlockType = "WORKBENCH") {
    return (at: BlockCellPosition): BlockType | undefined =>
      at[0] === cell[0] && at[1] === cell[1] && at[2] === cell[2] ? block_type : undefined;
  }

  test("a station beside the crafter is in reach, one across the room is not", () => {
    expect(findCraftingStationsInReach([0.5, 0, 0.5], lookupWith([1, 0, 0]))).toEqual([
      "workbench",
    ]);
    expect(
      findCraftingStationsInReach([0.5, 0, 0.5], lookupWith([CRAFTING_STATION_REACH + 2, 0, 0])),
    ).toEqual([]);
    expect(isCellWithinCraftingReach([0.5, 0, 0.5], [3, 1, 0])).toBe(true);
    expect(isCellWithinCraftingReach([0.5, 0, 0.5], [5, 1, 0])).toBe(false);
  });

  test("a campfire is a station; other blocks are not", () => {
    expect(findCraftingStationsInReach([0.5, 0, 0.5], lookupWith([0, 0, 1], "CAMPFIRE"))).toEqual([
      "campfire",
    ]);
    expect(findCraftingStationsInReach([0.5, 0, 0.5], lookupWith([0, 0, 1], "CHEST"))).toEqual([]);
  });
});
