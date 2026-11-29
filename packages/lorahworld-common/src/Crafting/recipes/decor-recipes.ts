// decor-recipes.ts
//
// The furnishings that make a house a home (see
// `@/Blocks/cottage-block-types.ts`): a hay bale bundled by hand from the
// wheat harvest, a bookshelf, a rug woven from sheared wool and a lantern
// put together at a workbench, and a flower pot fired over a campfire's coals with a flower
// planted in it.

import type { ICraftingRecipeDefinition } from "../CraftingRecipeDefinition";
import type { CraftingRecipeId } from "../CraftingRecipeId";

export const DECOR_RECIPES = {
  hay_bale: {
    recipe_id: "hay_bale",
    category: "decor",
    station: null,
    ingredients: [{ item_type_id: "wheat", quantity: 6 }],
    output: { item_type_id: "hay_bale", quantity: 1 },
  },
  bookshelf: {
    recipe_id: "bookshelf",
    category: "decor",
    station: "workbench",
    ingredients: [{ item_type_id: "oak_planks", quantity: 6 }],
    output: { item_type_id: "bookshelf", quantity: 1 },
  },
  woven_rug: {
    recipe_id: "woven_rug",
    category: "decor",
    station: "workbench",
    ingredients: [
      { item_type_id: "wool", quantity: 3 },
      { group_id: "red_flowers", quantity: 1 },
    ],
    output: { item_type_id: "woven_rug", quantity: 2 },
  },
  flower_pot: {
    recipe_id: "flower_pot",
    category: "decor",
    station: "campfire",
    ingredients: [
      { item_type_id: "dirt_block", quantity: 2 },
      { group_id: "flowers", quantity: 1 },
    ],
    output: { item_type_id: "flower_pot", quantity: 1 },
  },
  lantern: {
    recipe_id: "lantern",
    category: "decor",
    station: "workbench",
    ingredients: [
      { item_type_id: "torch", quantity: 1 },
      { item_type_id: "glass_flask", quantity: 1 },
      { item_type_id: "tree_stick", quantity: 2 },
    ],
    output: { item_type_id: "lantern", quantity: 1 },
  },
} as const satisfies Partial<Record<CraftingRecipeId, ICraftingRecipeDefinition>>;
