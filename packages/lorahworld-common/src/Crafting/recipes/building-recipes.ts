// building-recipes.ts
//
// Things to build with: a campfire laid and planks sawn by hand — oak from
// any log, rosy cherry and creamy birch from their own logs — and at a
// workbench the chest, the dressed stone the abandoned castles are built
// of and the oak fence.

import type { ICraftingRecipeDefinition } from "../CraftingRecipeDefinition";
import type { CraftingRecipeId } from "../CraftingRecipeId";

export const BUILDING_RECIPES = {
  campfire: {
    recipe_id: "campfire",
    category: "building",
    station: null,
    ingredients: [
      { group_id: "logs", quantity: 2 },
      { item_type_id: "stones", quantity: 3 },
    ],
    output: { item_type_id: "campfire", quantity: 1 },
  },
  oak_planks: {
    recipe_id: "oak_planks",
    category: "building",
    station: null,
    ingredients: [{ group_id: "logs", quantity: 1 }],
    output: { item_type_id: "oak_planks", quantity: 4 },
  },
  chest: {
    recipe_id: "chest",
    category: "building",
    station: "workbench",
    ingredients: [{ group_id: "logs", quantity: 6 }],
    output: { item_type_id: "chest", quantity: 1 },
  },
  stone_bricks: {
    recipe_id: "stone_bricks",
    category: "building",
    station: "workbench",
    ingredients: [{ item_type_id: "stone_block", quantity: 4 }],
    output: { item_type_id: "stone_bricks", quantity: 4 },
  },
  cobblestone: {
    recipe_id: "cobblestone",
    category: "building",
    station: "workbench",
    ingredients: [{ item_type_id: "stones", quantity: 4 }],
    output: { item_type_id: "cobblestone", quantity: 1 },
  },
  stone_stairs: {
    recipe_id: "stone_stairs",
    category: "building",
    station: "workbench",
    ingredients: [{ item_type_id: "stone_bricks", quantity: 6 }],
    output: { item_type_id: "stone_stairs", quantity: 4 },
  },
  stone_battlement: {
    recipe_id: "stone_battlement",
    category: "building",
    station: "workbench",
    ingredients: [{ item_type_id: "stone_bricks", quantity: 3 }],
    output: { item_type_id: "stone_battlement", quantity: 2 },
  },
  oak_fence: {
    recipe_id: "oak_fence",
    category: "building",
    station: "workbench",
    ingredients: [
      { item_type_id: "oak_planks", quantity: 2 },
      { item_type_id: "tree_stick", quantity: 2 },
    ],
    output: { item_type_id: "oak_fence", quantity: 3 },
  },
  cherry_planks: {
    recipe_id: "cherry_planks",
    category: "building",
    station: null,
    ingredients: [{ item_type_id: "cherry_log", quantity: 1 }],
    output: { item_type_id: "cherry_planks", quantity: 4 },
  },
  birch_planks: {
    recipe_id: "birch_planks",
    category: "building",
    station: null,
    ingredients: [{ item_type_id: "birch_log", quantity: 1 }],
    output: { item_type_id: "birch_planks", quantity: 4 },
  },
} as const satisfies Partial<Record<CraftingRecipeId, ICraftingRecipeDefinition>>;
