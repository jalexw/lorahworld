// material-recipes.ts
//
// The raw materials other recipes are made of: sticks split from a log by
// hand, and glass flasks blown from sand over a campfire.

import type { ICraftingRecipeDefinition } from "../CraftingRecipeDefinition";
import type { CraftingRecipeId } from "../CraftingRecipeId";

export const MATERIAL_RECIPES = {
  tree_sticks: {
    recipe_id: "tree_sticks",
    category: "materials",
    station: null,
    ingredients: [{ group_id: "logs", quantity: 1 }],
    output: { item_type_id: "tree_stick", quantity: 4 },
  },
  glass_flasks: {
    recipe_id: "glass_flasks",
    category: "materials",
    station: "campfire",
    ingredients: [{ item_type_id: "sand_block", quantity: 2 }],
    output: { item_type_id: "glass_flask", quantity: 3 },
  },
} as const satisfies Partial<Record<CraftingRecipeId, ICraftingRecipeDefinition>>;
