import { describe, expect, test } from "bun:test";
import {
  CRAFTING_MATERIAL_GROUPS,
  CRAFTING_STATIONS,
  craftRecipe,
  getCraftingRecipe,
  listCraftingRecipesInCategory,
  listRecipesUsing,
} from "./index";
import {
  COOKING_ITEM_TYPE_IDS,
  FLOWER_ITEM_TYPE_IDS,
  getItemTypeDefinition,
  type ItemTypeId,
} from "@/Inventory";
import { createInventoryItem } from "@/Inventory/createInventoryItem";
import {
  countItemsOfType,
  createEmptyInventorySlots,
  type InventorySlots,
} from "@/Inventory/inventory-slots";

function slotsWith(...stacks: [ItemTypeId, number][]): InventorySlots {
  const slots = createEmptyInventorySlots();
  stacks.forEach(([item_type_id, quantity], index) => {
    slots[index] = createInventoryItem(item_type_id, 0, quantity);
  });
  return slots;
}

/** Health a food mends, and over how long. */
function healOf(item_type_id: ItemTypeId): { amount: number; seconds: number } {
  const action = getItemTypeDefinition(item_type_id).use_action;
  if (action?.kind !== "consume") {
    throw new Error(`${item_type_id} is not food`);
  }
  return { amount: action.heal_amount, seconds: action.heal_duration_seconds };
}

describe("home cooking", () => {
  test("every dish is food cooked over a campfire, and the campfire opens on its cooking", () => {
    const cooking = listCraftingRecipesInCategory("cooking");
    expect(cooking.map((recipe) => recipe.output.item_type_id).sort()).toEqual(
      [...COOKING_ITEM_TYPE_IDS].sort(),
    );
    for (const recipe of cooking) {
      expect(recipe.station).toBe("campfire");
      expect(getItemTypeDefinition(recipe.output.item_type_id).use_action?.kind).toBe("consume");
    }
    expect(CRAFTING_STATIONS.campfire.opens_on).toBe("cooking");
  });

  test("a dish mends more than its ingredients would eaten raw", () => {
    for (const recipe of listCraftingRecipesInCategory("cooking")) {
      const dish: number = healOf(recipe.output.item_type_id).amount * recipe.output.quantity;
      let raw = 0;
      for (const ingredient of recipe.ingredients) {
        if ("item_type_id" in ingredient) {
          const action = getItemTypeDefinition(ingredient.item_type_id).use_action;
          raw += action?.kind === "consume" ? action.heal_amount * ingredient.quantity : 0;
        }
      }
      expect(dish).toBeGreaterThan(raw);
    }
  });

  test("wheat finally feeds someone: bread is baked from it, and it goes into pies, tarts, rugs and hay", () => {
    const uses = listRecipesUsing("wheat").map((recipe) => recipe.recipe_id);
    for (const recipe_id of ["bread", "berry_tart", "pumpkin_pie", "woven_rug", "hay_bale"] as const) {
      expect(uses).toContain(recipe_id);
    }
    const crafted = craftRecipe(slotsWith(["wheat", 6]), getCraftingRecipe("bread"), 2, {
      stations: ["campfire"],
    });
    expect(crafted.crafted).toBe(2);
    expect(countItemsOfType(crafted.slots, "bread")).toBe(2);
    expect(countItemsOfType(crafted.slots, "wheat")).toBe(0);
  });

  test("cooking needs the fire: no campfire, no pie", () => {
    const slots = slotsWith(["pumpkin", 1], ["wheat", 2], ["honey", 1]);
    const refused = craftRecipe(slots, getCraftingRecipe("pumpkin_pie"), 1, { stations: [] });
    expect(refused.crafted).toBe(0);
    expect(refused.refusal).toBe("needs_station");
    const baked = craftRecipe(slots, getCraftingRecipe("pumpkin_pie"), 1, { stations: ["campfire"] });
    expect(countItemsOfType(baked.slots, "pumpkin_pie")).toBe(getCraftingRecipe("pumpkin_pie").output.quantity);
  });
});

describe("decor", () => {
  test("a flower pot takes any flower, fired with earth over a campfire", () => {
    expect(CRAFTING_MATERIAL_GROUPS.flowers.item_type_ids).toEqual(FLOWER_ITEM_TYPE_IDS);
    const recipe = getCraftingRecipe("flower_pot");
    expect(recipe.station).toBe("campfire");
    for (const flower of ["daisy", "lavender", "sunflower"] as const) {
      const crafted = craftRecipe(slotsWith(["dirt_block", 2], [flower, 1]), recipe, 1, {
        stations: ["campfire"],
      });
      expect(countItemsOfType(crafted.slots, "flower_pot")).toBe(1);
    }
  });

  test("a lantern is a torch behind glass, framed at a workbench", () => {
    const recipe = getCraftingRecipe("lantern");
    expect(recipe.station).toBe("workbench");
    const crafted = craftRecipe(
      slotsWith(["torch", 1], ["glass_flask", 1], ["tree_stick", 2]),
      recipe,
      1,
      { stations: ["workbench"] },
    );
    expect(countItemsOfType(crafted.slots, "lantern")).toBe(1);
  });

  test("every decor recipe makes a cottage furnishing", () => {
    const outputs = listCraftingRecipesInCategory("decor").map((recipe) => recipe.output.item_type_id);
    expect(outputs.sort()).toEqual(["bookshelf", "flower_pot", "hay_bale", "lantern", "woven_rug"]);
  });

  test("cherry and birch planks are sawn by hand from their own logs, oak planks from any", () => {
    expect(getCraftingRecipe("cherry_planks").ingredients).toEqual([
      { item_type_id: "cherry_log", quantity: 1 },
    ]);
    expect(getCraftingRecipe("birch_planks").ingredients).toEqual([
      { item_type_id: "birch_log", quantity: 1 },
    ]);
    expect(getCraftingRecipe("cherry_planks").station).toBeNull();
    expect(getCraftingRecipe("birch_planks").output.quantity).toBe(4);
  });
});
