import { describe, expect, test } from "bun:test";
import { dyeIds } from "./DyeId";
import { DYES, findDyeForItemType, listDyeDefinitions } from "./dye-registry";
import { canDyeItem, isDyeableItem } from "./dyeing";
import { getItemTypeDefinition, listItemTypeDefinitions } from "@/Inventory/item-type-registry";
import { isItemTypeId } from "@/Inventory/ItemTypeId";
import { DYE_ITEM_TYPE_IDS } from "@/Inventory/dye-item-types";
import { listRecipesMaking, listRecipesUsing, getCraftingRecipe } from "@/Crafting/recipe-registry";
import { craftRecipe } from "@/Crafting/craft-recipe";
import { createEmptyInventorySlots, countItemsOfType } from "@/Inventory/inventory-slots";
import { createInventoryItem } from "@/Inventory/createInventoryItem";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";

function slotsWith(...stacks: [ItemTypeId, number][]) {
  const slots = createEmptyInventorySlots();
  stacks.forEach(([item_type_id, quantity], index) => {
    slots[index] = createInventoryItem(item_type_id, 0, quantity);
  });
  return slots;
}

describe("the dyes", () => {
  test("every dye is an item, in a colour of its own, and can be made", () => {
    const colors = new Set<string>();
    for (const dye of listDyeDefinitions()) {
      expect(isItemTypeId(dye.item_type_id)).toBe(true);
      expect(getItemTypeDefinition(dye.item_type_id).display_name).toBe(dye.display_name);
      expect(findDyeForItemType(dye.item_type_id)).toBe(dye);
      expect(dye.color).toMatch(/^#[0-9a-f]{6}$/);
      colors.add(dye.color);
      const recipes = listRecipesMaking(dye.item_type_id);
      expect(recipes.length).toBeGreaterThan(0);
      for (const recipe of recipes) {
        expect(recipe.category).toBe("dyes");
        expect(recipe.station).toBeNull();
      }
    }
    expect(colors.size).toBe(dyeIds.length);
    expect(DYE_ITEM_TYPE_IDS.map((id) => findDyeForItemType(id)?.dye_id)).toEqual([...dyeIds]);
    expect(findDyeForItemType("wool")).toBeNull();
  });

  test("a flower grinds into two pouches; orange and pink are mixed", () => {
    const red = craftRecipe(slotsWith(["poppy", 1]), getCraftingRecipe("red_dye"), 1, { stations: [] });
    expect(countItemsOfType(red.slots, "red_dye")).toBe(2);
    const orange = craftRecipe(slotsWith(["red_dye", 1], ["yellow_dye", 1]), getCraftingRecipe("orange_dye"), 1, {
      stations: [],
    });
    expect(countItemsOfType(orange.slots, "orange_dye")).toBe(2);
  });

  test("the garments that take a dye are the tintable wearables, and nothing else", () => {
    for (const item of listItemTypeDefinitions()) {
      expect(isDyeableItem({ item_type_id: item.item_type_id })).toBe(item.wearable?.tintable === true);
    }
    expect(canDyeItem({ item_type_id: "knit_cap" }, DYES.blue)).toBe(true);
    expect(canDyeItem({ item_type_id: "knit_cap", color: DYES.blue.color }, DYES.blue)).toBe(false);
    expect(canDyeItem(null, DYES.blue)).toBe(false);
  });
});

describe("wool", () => {
  test("knits caps, stitches quilts and rugs, stuffs beds and strings fishing rods", () => {
    const uses = listRecipesUsing("wool").map((recipe) => recipe.recipe_id).sort();
    expect(uses).toEqual(["bed", "fishing_rod", "knit_cap", "patchwork_quilt", "woven_rug"]);
  });

  test("a bed is wool over any planks, at a workbench", () => {
    const recipe = getCraftingRecipe("bed");
    expect(recipe.station).toBe("workbench");
    const crafted = craftRecipe(slotsWith(["wool", 3], ["birch_planks", 2], ["pine_planks", 1]), recipe, 1, {
      stations: ["workbench"],
    });
    expect(countItemsOfType(crafted.slots, "bed")).toBe(1);
    expect(getItemTypeDefinition("bed").use_action).toEqual({ kind: "place_block", block_type: "BED" });
  });

  test("shears are knapped at a workbench and shear", () => {
    const recipe = getCraftingRecipe("shears");
    expect(recipe.station).toBe("workbench");
    expect(getItemTypeDefinition("shears").use_action).toEqual({ kind: "shear" });
  });
});
