// dye-recipes.ts
//
// The dyes (see `@/Dyes`), ground by hand: two pouches from one flower or
// plant of the colour — red from a red flower, yellow from a yellow one,
// blue from a blue one, purple from lavender or an orchid, white from a
// white flower, green from a fern, brown from a mushroom, black from
// nightshade — and the in-between colours mixed from two others: orange
// from red and yellow, pink from red and white.

import type { ICraftingRecipeDefinition } from "../CraftingRecipeDefinition";
import type { CraftingRecipeId } from "../CraftingRecipeId";

/** How many pouches of dye one flower (or one mix) makes. */
export const DYE_RECIPE_OUTPUT_QUANTITY = 2 as const satisfies number;

export const DYE_RECIPES = {
  red_dye: {
    recipe_id: "red_dye",
    category: "dyes",
    station: null,
    ingredients: [{ group_id: "red_flowers", quantity: 1 }],
    output: { item_type_id: "red_dye", quantity: DYE_RECIPE_OUTPUT_QUANTITY },
  },
  orange_dye: {
    recipe_id: "orange_dye",
    category: "dyes",
    station: null,
    ingredients: [
      { item_type_id: "red_dye", quantity: 1 },
      { item_type_id: "yellow_dye", quantity: 1 },
    ],
    output: { item_type_id: "orange_dye", quantity: DYE_RECIPE_OUTPUT_QUANTITY },
  },
  yellow_dye: {
    recipe_id: "yellow_dye",
    category: "dyes",
    station: null,
    ingredients: [{ group_id: "yellow_flowers", quantity: 1 }],
    output: { item_type_id: "yellow_dye", quantity: DYE_RECIPE_OUTPUT_QUANTITY },
  },
  green_dye: {
    recipe_id: "green_dye",
    category: "dyes",
    station: null,
    ingredients: [{ item_type_id: "fern", quantity: 1 }],
    output: { item_type_id: "green_dye", quantity: DYE_RECIPE_OUTPUT_QUANTITY },
  },
  blue_dye: {
    recipe_id: "blue_dye",
    category: "dyes",
    station: null,
    ingredients: [{ group_id: "blue_flowers", quantity: 1 }],
    output: { item_type_id: "blue_dye", quantity: DYE_RECIPE_OUTPUT_QUANTITY },
  },
  purple_dye: {
    recipe_id: "purple_dye",
    category: "dyes",
    station: null,
    ingredients: [{ group_id: "purple_flowers", quantity: 1 }],
    output: { item_type_id: "purple_dye", quantity: DYE_RECIPE_OUTPUT_QUANTITY },
  },
  pink_dye: {
    recipe_id: "pink_dye",
    category: "dyes",
    station: null,
    ingredients: [
      { item_type_id: "red_dye", quantity: 1 },
      { item_type_id: "white_dye", quantity: 1 },
    ],
    output: { item_type_id: "pink_dye", quantity: DYE_RECIPE_OUTPUT_QUANTITY },
  },
  white_dye: {
    recipe_id: "white_dye",
    category: "dyes",
    station: null,
    ingredients: [{ group_id: "white_flowers", quantity: 1 }],
    output: { item_type_id: "white_dye", quantity: DYE_RECIPE_OUTPUT_QUANTITY },
  },
  brown_dye: {
    recipe_id: "brown_dye",
    category: "dyes",
    station: null,
    ingredients: [{ item_type_id: "mushroom", quantity: 1 }],
    output: { item_type_id: "brown_dye", quantity: DYE_RECIPE_OUTPUT_QUANTITY },
  },
  black_dye: {
    recipe_id: "black_dye",
    category: "dyes",
    station: null,
    ingredients: [{ item_type_id: "nightshade", quantity: 1 }],
    output: { item_type_id: "black_dye", quantity: DYE_RECIPE_OUTPUT_QUANTITY },
  },
} as const satisfies Partial<Record<CraftingRecipeId, ICraftingRecipeDefinition>>;
