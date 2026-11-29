// clothing-recipes.ts
//
// Things to wear that can be made from what the land gives: a flower crown
// woven by hand from a handful of meadow flowers (any mix of them), and a
// knit cap knitted by hand from sheared wool (it comes off the needles in
// its default red — dye it to taste, see `@/Dyes`). The rest of the
// clothes come from loot — there is no cloth to sew yet.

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
  knit_cap: {
    recipe_id: "knit_cap",
    category: "clothing",
    station: null,
    ingredients: [{ item_type_id: "wool", quantity: 3 }],
    output: { item_type_id: "knit_cap", quantity: 1 },
  },
} as const satisfies Partial<Record<CraftingRecipeId, ICraftingRecipeDefinition>>;
