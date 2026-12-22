import { describe, expect, test } from "bun:test";
import {
  CRAFTING_MATERIAL_GROUPS,
  CRAFTING_STATIONS,
  craftRecipe,
  getCraftingMaterialGroup,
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
        // A group ingredient counts as its most mending item
        const item_type_ids =
          "item_type_id" in ingredient
            ? [ingredient.item_type_id]
            : getCraftingMaterialGroup(ingredient.group_id).item_type_ids;
        const heals = item_type_ids.map((item_type_id) => {
          const action = getItemTypeDefinition(item_type_id).use_action;
          return action?.kind === "consume" ? action.heal_amount : 0;
        });
        raw += Math.max(0, ...heals) * ingredient.quantity;
      }
      expect(dish).toBeGreaterThan(raw);
    }
  });

  test("wheat finally feeds someone: bread is baked from it, and it goes into pies, tarts and hay", () => {
    const uses = listRecipesUsing("wheat").map((recipe) => recipe.recipe_id);
    for (const recipe_id of ["bread", "berry_tart", "pumpkin_pie", "hay_bale"] as const) {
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

  test("every decor recipe makes a cottage, village or castle furnishing (the fountain, the cottagecore decorations, the weapon rack, the bed, the crate and the woodpile among them)", () => {
    const outputs = listCraftingRecipesInCategory("decor").map((recipe) => recipe.output.item_type_id);
    expect(outputs.sort()).toEqual([
      "bed",
      "bookshelf",
      "candles",
      "crate",
      "crockery_dresser",
      "flower_pot",
      "fountain",
      "hay_bale",
      "lantern",
      "oak_chair",
      "oak_table",
      "pantry_shelf",
      "patchwork_quilt",
      "picnic_basket",
      "picnic_blanket",
      "rose_trellis",
      "tea_table",
      "weapon_rack",
      "woodpile",
      "woven_rug",
    ]);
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

describe("the village's recipes", () => {
  test("pine planks and thatch by hand; clay bricks fired over a campfire; the rest at a workbench", () => {
    expect(getCraftingRecipe("pine_planks").ingredients).toEqual([{ item_type_id: "pine_log", quantity: 1 }]);
    expect(getCraftingRecipe("pine_planks").station).toBeNull();
    expect(getCraftingRecipe("thatch").station).toBeNull();
    expect(getCraftingRecipe("clay_bricks").station).toBe("campfire");
    for (const recipe_id of [
      "oak_stairs",
      "thatch_stairs",
      "plaster",
      "timber_frame",
      "glass_window",
      "barrel",
      "oak_table",
      "oak_chair",
    ] as const) {
      expect(getCraftingRecipe(recipe_id).station).toBe("workbench");
    }
  });

  test("a thatched roof starts in the wheat field: wheat to thatch to thatch stairs", () => {
    const tied = craftRecipe(slotsWith(["wheat", 12]), getCraftingRecipe("thatch"), 3, { stations: [] });
    expect(countItemsOfType(tied.slots, "thatch")).toBe(6);
    const stepped = craftRecipe(tied.slots, getCraftingRecipe("thatch_stairs"), 1, {
      stations: ["workbench"],
    });
    expect(countItemsOfType(stepped.slots, "thatch_stairs")).toBe(4);
    expect(countItemsOfType(stepped.slots, "thatch")).toBe(0);
  });

  test("a glass window is blown glass in an oak frame", () => {
    const crafted = craftRecipe(
      slotsWith(["glass_flask", 2], ["oak_planks", 1]),
      getCraftingRecipe("glass_window"),
      1,
      { stations: ["workbench"] },
    );
    expect(countItemsOfType(crafted.slots, "glass_window")).toBe(2);
  });

  test("the stone pickaxe is knapped like the axe, and quarries stone four times as fast", () => {
    expect(getCraftingRecipe("stone_pickaxe").ingredients).toEqual(getCraftingRecipe("stone_axe").ingredients);
    expect(getItemTypeDefinition("stone_pickaxe").mining_speed).toEqual({ stone: 4, earth: 2 });
  });

  test("meat roasts over the campfire, and wheat and honey bake into honey cakes", () => {
    expect(healOf("roast_meat").amount).toBeGreaterThan(healOf("meat").amount);
    const baked = craftRecipe(
      slotsWith(["wheat", 2], ["honey", 1], ["berries", 1]),
      getCraftingRecipe("honey_cake"),
      1,
      { stations: ["campfire"] },
    );
    expect(countItemsOfType(baked.slots, "honey_cake")).toBe(2);
  });
});
