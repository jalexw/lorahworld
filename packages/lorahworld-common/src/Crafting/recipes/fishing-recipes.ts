// fishing-recipes.ts
//
// The angler's recipes (see `@/Fishing`): the fishing rod, whittled from
// sticks and strung with a line of twisted fibre (tall grass or wool) by
// hand; grilled fish, any common fish cooked over a campfire; and a potion
// of water breathing brewed from a pufferfish at an alchemy table — the
// lily-and-fern draught's other recipe.

import type { ICraftingRecipeDefinition } from "../CraftingRecipeDefinition";
import type { CraftingRecipeId } from "../CraftingRecipeId";

export const FISHING_RECIPES = {
  fishing_rod: {
    recipe_id: "fishing_rod",
    category: "tools",
    station: null,
    ingredients: [
      { item_type_id: "tree_stick", quantity: 3 },
      { group_id: "fibre", quantity: 2 },
    ],
    output: { item_type_id: "fishing_rod", quantity: 1 },
  },
  grilled_fish: {
    recipe_id: "grilled_fish",
    category: "cooking",
    station: "campfire",
    ingredients: [{ group_id: "raw_fish", quantity: 1 }],
    output: { item_type_id: "grilled_fish", quantity: 1 },
  },
  pufferfish_water_breathing_potion: {
    recipe_id: "pufferfish_water_breathing_potion",
    category: "potions",
    station: "alchemy_table",
    ingredients: [
      { item_type_id: "glass_flask", quantity: 1 },
      { item_type_id: "pufferfish", quantity: 1 },
    ],
    output: { item_type_id: "water_breathing_potion", quantity: 1 },
    training: { tree_id: "alchemy", experience: 15 },
  },
} as const satisfies Partial<Record<CraftingRecipeId, ICraftingRecipeDefinition>>;
