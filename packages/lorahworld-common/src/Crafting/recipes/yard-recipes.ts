// yard-recipes.ts
//
// The yard blocks (see `@/Blocks/yard-block-types.ts`). By hand: a hedge
// packed from any leaves, a woodpile split from any logs, and sticks split
// back out of a woodpile — as many as its log would have given. At a
// workbench: the crate, nailed together from any planks.

import type { ICraftingRecipeDefinition } from "../CraftingRecipeDefinition";
import type { CraftingRecipeId } from "../CraftingRecipeId";

export const YARD_RECIPES = {
  hedge: {
    recipe_id: "hedge",
    category: "building",
    station: null,
    ingredients: [{ group_id: "leaves", quantity: 4 }],
    output: { item_type_id: "hedge", quantity: 2 },
  },
  crate: {
    recipe_id: "crate",
    category: "decor",
    station: "workbench",
    ingredients: [{ group_id: "planks", quantity: 4 }],
    output: { item_type_id: "crate", quantity: 2 },
  },
  woodpile: {
    recipe_id: "woodpile",
    category: "decor",
    station: null,
    ingredients: [{ group_id: "logs", quantity: 2 }],
    output: { item_type_id: "woodpile", quantity: 2 },
  },
  woodpile_sticks: {
    recipe_id: "woodpile_sticks",
    category: "materials",
    station: null,
    ingredients: [{ item_type_id: "woodpile", quantity: 1 }],
    output: { item_type_id: "tree_stick", quantity: 4 },
  },
} as const satisfies Partial<Record<CraftingRecipeId, ICraftingRecipeDefinition>>;
