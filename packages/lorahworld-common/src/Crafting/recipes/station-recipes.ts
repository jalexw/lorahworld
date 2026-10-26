// station-recipes.ts
//
// The crafting stations themselves: a workbench knocked together by hand
// from logs, and at the workbench an alchemy table — a flask on it to
// start the collection.

import type { ICraftingRecipeDefinition } from "../CraftingRecipeDefinition";
import type { CraftingRecipeId } from "../CraftingRecipeId";

export const STATION_RECIPES = {
  workbench: {
    recipe_id: "workbench",
    category: "stations",
    station: null,
    ingredients: [{ group_id: "logs", quantity: 4 }],
    output: { item_type_id: "workbench", quantity: 1 },
  },
  alchemy_table: {
    recipe_id: "alchemy_table",
    category: "stations",
    station: "workbench",
    ingredients: [
      { group_id: "logs", quantity: 3 },
      { group_id: "stone", quantity: 2 },
      { item_type_id: "glass_flask", quantity: 1 },
    ],
    output: { item_type_id: "alchemy_table", quantity: 1 },
  },
} as const satisfies Partial<Record<CraftingRecipeId, ICraftingRecipeDefinition>>;
