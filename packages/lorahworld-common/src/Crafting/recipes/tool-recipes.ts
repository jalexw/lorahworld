// tool-recipes.ts
//
// Tools and their supplies: the stone axe, the stone pickaxe, the hoe and
// arrows knapped at a workbench, and torches twisted together by hand.

import type { ICraftingRecipeDefinition } from "../CraftingRecipeDefinition";
import type { CraftingRecipeId } from "../CraftingRecipeId";

export const TOOL_RECIPES = {
  stone_axe: {
    recipe_id: "stone_axe",
    category: "tools",
    station: "workbench",
    ingredients: [
      { item_type_id: "tree_stick", quantity: 2 },
      { item_type_id: "stones", quantity: 3 },
    ],
    output: { item_type_id: "stone_axe", quantity: 1 },
  },
  stone_pickaxe: {
    recipe_id: "stone_pickaxe",
    category: "tools",
    station: "workbench",
    ingredients: [
      { item_type_id: "tree_stick", quantity: 2 },
      { item_type_id: "stones", quantity: 3 },
    ],
    output: { item_type_id: "stone_pickaxe", quantity: 1 },
  },
  hoe: {
    recipe_id: "hoe",
    category: "tools",
    station: "workbench",
    ingredients: [
      { item_type_id: "tree_stick", quantity: 2 },
      { item_type_id: "stones", quantity: 2 },
    ],
    output: { item_type_id: "hoe", quantity: 1 },
  },
  arrows: {
    recipe_id: "arrows",
    category: "tools",
    station: "workbench",
    ingredients: [
      { item_type_id: "tree_stick", quantity: 1 },
      { item_type_id: "stones", quantity: 1 },
    ],
    output: { item_type_id: "arrow", quantity: 4 },
  },
  torches: {
    recipe_id: "torches",
    category: "tools",
    station: null,
    ingredients: [
      { item_type_id: "tree_stick", quantity: 1 },
      { group_id: "kindling", quantity: 1 },
    ],
    output: { item_type_id: "torch", quantity: 2 },
  },
} as const satisfies Partial<Record<CraftingRecipeId, ICraftingRecipeDefinition>>;
