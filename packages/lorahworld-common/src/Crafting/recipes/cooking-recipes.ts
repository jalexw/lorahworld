// cooking-recipes.ts
//
// Home cooking over a campfire (see `@/Inventory/cooking-item-types.ts`):
// a loaf from the wheat harvest, berry tarts sweetened with honey, a
// pumpkin pie baked whole and cut into slices, a bowl of mushroom stew,
// game roasted on a spit and honey cakes. Each dish mends more than its
// ingredients eaten raw.

import type { ICraftingRecipeDefinition } from "../CraftingRecipeDefinition";
import type { CraftingRecipeId } from "../CraftingRecipeId";

export const COOKING_RECIPES = {
  bread: {
    recipe_id: "bread",
    category: "cooking",
    station: "campfire",
    ingredients: [{ item_type_id: "wheat", quantity: 3 }],
    output: { item_type_id: "bread", quantity: 1 },
  },
  berry_tart: {
    recipe_id: "berry_tart",
    category: "cooking",
    station: "campfire",
    ingredients: [
      { item_type_id: "berries", quantity: 3 },
      { item_type_id: "wheat", quantity: 1 },
      { item_type_id: "honey", quantity: 1 },
    ],
    output: { item_type_id: "berry_tart", quantity: 2 },
  },
  pumpkin_pie: {
    recipe_id: "pumpkin_pie",
    category: "cooking",
    station: "campfire",
    ingredients: [
      { item_type_id: "pumpkin", quantity: 1 },
      { item_type_id: "wheat", quantity: 2 },
      { item_type_id: "honey", quantity: 1 },
    ],
    output: { item_type_id: "pumpkin_pie", quantity: 3 },
  },
  mushroom_stew: {
    recipe_id: "mushroom_stew",
    category: "cooking",
    station: "campfire",
    ingredients: [{ item_type_id: "mushroom", quantity: 3 }],
    output: { item_type_id: "mushroom_stew", quantity: 1 },
  },
  roast_meat: {
    recipe_id: "roast_meat",
    category: "cooking",
    station: "campfire",
    ingredients: [{ item_type_id: "meat", quantity: 1 }],
    output: { item_type_id: "roast_meat", quantity: 1 },
  },
  honey_cake: {
    recipe_id: "honey_cake",
    category: "cooking",
    station: "campfire",
    ingredients: [
      { item_type_id: "wheat", quantity: 2 },
      { item_type_id: "honey", quantity: 1 },
      { item_type_id: "berries", quantity: 1 },
    ],
    output: { item_type_id: "honey_cake", quantity: 2 },
  },
} as const satisfies Partial<Record<CraftingRecipeId, ICraftingRecipeDefinition>>;
