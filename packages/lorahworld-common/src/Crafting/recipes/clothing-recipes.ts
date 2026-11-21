// clothing-recipes.ts
//
// Things to wear that can be made from what the land gives: a flower crown
// woven by hand from a handful of meadow flowers (any mix of them). The
// clothes themselves come from loot — there is no cloth to sew yet.

import type { ICraftingRecipeDefinition } from "../CraftingRecipeDefinition";
import type { CraftingRecipeId } from "../CraftingRecipeId";

export const CLOTHING_RECIPES = {
  flower_crown: {
    recipe_id: "flower_crown",
    category: "clothing",
    station: null,
    ingredients: [{ group_id: "flowers", quantity: 6 }],
    output: { item_type_id: "flower_crown", quantity: 1 },
  },
} as const satisfies Partial<Record<CraftingRecipeId, ICraftingRecipeDefinition>>;
