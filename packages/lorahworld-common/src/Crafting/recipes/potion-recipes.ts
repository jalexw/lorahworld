// potion-recipes.ts
//
// Brewing, at an alchemy table: each potion of the potion registry
// (`@/Potions`) from a glass flask and what grows, roams and lies about
// the world — flowers, berries and honey, mushrooms and ferns, meat, lake
// ice, a bird's nest's down, a wizard totem's rune stone. The greater
// healing draught is a healing one brewed again. Every brew trains
// alchemy by its `training.experience`, the rarer ingredients the more.

import type {
  ICraftingRecipeDefinition,
  TCraftingIngredient,
} from "../CraftingRecipeDefinition";
import type { CraftingRecipeId } from "../CraftingRecipeId";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";

/** The flask every brew but an upgrade starts from. */
const FLASK: TCraftingIngredient = { item_type_id: "glass_flask", quantity: 1 };

function brew(
  recipe_id: CraftingRecipeId,
  potion_item_type_id: ItemTypeId,
  ingredients: readonly TCraftingIngredient[],
  experience: number,
): ICraftingRecipeDefinition {
  return {
    recipe_id,
    category: "potions",
    station: "alchemy_table",
    ingredients,
    output: { item_type_id: potion_item_type_id, quantity: 1 },
    training: { tree_id: "alchemy", experience },
  };
}

export const POTION_RECIPES = {
  healing_potion: brew(
    "healing_potion",
    "healing_potion",
    [FLASK, { item_type_id: "berries", quantity: 2 }, { group_id: "red_flowers", quantity: 1 }],
    10,
  ),
  greater_healing_potion: brew(
    "greater_healing_potion",
    "greater_healing_potion",
    [
      { item_type_id: "healing_potion", quantity: 1 },
      { item_type_id: "honey", quantity: 1 },
      { item_type_id: "edelweiss", quantity: 1 },
    ],
    25,
  ),
  mana_potion: brew(
    "mana_potion",
    "mana_potion",
    [FLASK, { group_id: "blue_flowers", quantity: 1 }, { item_type_id: "mushroom", quantity: 1 }],
    10,
  ),
  swiftness_potion: brew(
    "swiftness_potion",
    "swiftness_potion",
    [FLASK, { item_type_id: "dandelion", quantity: 1 }, { item_type_id: "wheat", quantity: 2 }],
    12,
  ),
  featherfall_potion: brew(
    "featherfall_potion",
    "featherfall_potion",
    [FLASK, { item_type_id: "bird_nest", quantity: 1 }, { item_type_id: "daisy", quantity: 1 }],
    15,
  ),
  water_walking_potion: brew(
    "water_walking_potion",
    "water_walking_potion",
    [FLASK, { item_type_id: "lily", quantity: 1 }, { item_type_id: "ice_block", quantity: 1 }],
    15,
  ),
  water_breathing_potion: brew(
    "water_breathing_potion",
    "water_breathing_potion",
    [FLASK, { item_type_id: "lily", quantity: 1 }, { item_type_id: "fern", quantity: 2 }],
    15,
  ),
  stoneskin_potion: brew(
    "stoneskin_potion",
    "stoneskin_potion",
    [
      FLASK,
      { item_type_id: "mossy_stone_block", quantity: 1 },
      { item_type_id: "stones", quantity: 2 },
    ],
    15,
  ),
  might_potion: brew(
    "might_potion",
    "might_potion",
    [FLASK, { item_type_id: "meat", quantity: 1 }, { item_type_id: "poppy", quantity: 1 }],
    15,
  ),
  clarity_potion: brew(
    "clarity_potion",
    "clarity_potion",
    [FLASK, { item_type_id: "lavender", quantity: 1 }, { item_type_id: "honey", quantity: 1 }],
    15,
  ),
  shadows_potion: brew(
    "shadows_potion",
    "shadows_potion",
    [FLASK, { item_type_id: "nightshade", quantity: 1 }, { item_type_id: "mushroom", quantity: 1 }],
    20,
  ),
  glowing_potion: brew(
    "glowing_potion",
    "glowing_potion",
    [FLASK, { item_type_id: "torch", quantity: 1 }, { item_type_id: "sunflower", quantity: 1 }],
    12,
  ),
  warding_potion: brew(
    "warding_potion",
    "warding_potion",
    [FLASK, { item_type_id: "wizard_totem", quantity: 1 }, { item_type_id: "bluebell", quantity: 1 }],
    20,
  ),
} as const satisfies Partial<Record<CraftingRecipeId, ICraftingRecipeDefinition>>;
