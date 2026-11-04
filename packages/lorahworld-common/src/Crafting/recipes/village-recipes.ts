// village-recipes.ts
//
// The village blocks (see `@/Blocks/village-block-types.ts`). To build
// with: pine planks sawn by hand from a pine log and thatch tied by hand
// from the wheat harvest; clay bricks fired from earth and sand over a
// campfire; and at a workbench plaster mixed from earth, sand and straw,
// timber frames, oak and thatch stairs, glass windows from glass flasks
// and the barrel. To furnish with: the oak table and chair, joined at a
// workbench — and the water fountain (see `@/Blocks/fountain-block-types.ts`),
// carved at a workbench from stone bricks round a glass flask's spout.

import type { ICraftingRecipeDefinition } from "../CraftingRecipeDefinition";
import type { CraftingRecipeId } from "../CraftingRecipeId";

export const VILLAGE_RECIPES = {
  pine_planks: {
    recipe_id: "pine_planks",
    category: "building",
    station: null,
    ingredients: [{ item_type_id: "pine_log", quantity: 1 }],
    output: { item_type_id: "pine_planks", quantity: 4 },
  },
  oak_stairs: {
    recipe_id: "oak_stairs",
    category: "building",
    station: "workbench",
    ingredients: [{ item_type_id: "oak_planks", quantity: 6 }],
    output: { item_type_id: "oak_stairs", quantity: 4 },
  },
  thatch: {
    recipe_id: "thatch",
    category: "building",
    station: null,
    ingredients: [{ item_type_id: "wheat", quantity: 4 }],
    output: { item_type_id: "thatch", quantity: 2 },
  },
  thatch_stairs: {
    recipe_id: "thatch_stairs",
    category: "building",
    station: "workbench",
    ingredients: [{ item_type_id: "thatch", quantity: 6 }],
    output: { item_type_id: "thatch_stairs", quantity: 4 },
  },
  clay_bricks: {
    recipe_id: "clay_bricks",
    category: "building",
    station: "campfire",
    ingredients: [
      { item_type_id: "dirt_block", quantity: 2 },
      { item_type_id: "sand_block", quantity: 2 },
    ],
    output: { item_type_id: "clay_bricks", quantity: 4 },
  },
  plaster: {
    recipe_id: "plaster",
    category: "building",
    station: "workbench",
    ingredients: [
      { item_type_id: "dirt_block", quantity: 1 },
      { item_type_id: "sand_block", quantity: 1 },
      { item_type_id: "wheat", quantity: 1 },
    ],
    output: { item_type_id: "plaster", quantity: 4 },
  },
  timber_frame: {
    recipe_id: "timber_frame",
    category: "building",
    station: "workbench",
    ingredients: [
      { item_type_id: "plaster", quantity: 2 },
      { item_type_id: "tree_stick", quantity: 2 },
    ],
    output: { item_type_id: "timber_frame", quantity: 2 },
  },
  glass_window: {
    recipe_id: "glass_window",
    category: "building",
    station: "workbench",
    ingredients: [
      { item_type_id: "glass_flask", quantity: 2 },
      { item_type_id: "oak_planks", quantity: 1 },
    ],
    output: { item_type_id: "glass_window", quantity: 2 },
  },
  barrel: {
    recipe_id: "barrel",
    category: "building",
    station: "workbench",
    ingredients: [{ item_type_id: "oak_planks", quantity: 6 }],
    output: { item_type_id: "barrel", quantity: 1 },
  },
  oak_table: {
    recipe_id: "oak_table",
    category: "decor",
    station: "workbench",
    ingredients: [
      { item_type_id: "oak_planks", quantity: 3 },
      { item_type_id: "tree_stick", quantity: 4 },
    ],
    output: { item_type_id: "oak_table", quantity: 1 },
  },
  oak_chair: {
    recipe_id: "oak_chair",
    category: "decor",
    station: "workbench",
    ingredients: [
      { item_type_id: "oak_planks", quantity: 2 },
      { item_type_id: "tree_stick", quantity: 3 },
    ],
    output: { item_type_id: "oak_chair", quantity: 1 },
  },
  fountain: {
    recipe_id: "fountain",
    category: "decor",
    station: "workbench",
    ingredients: [
      { item_type_id: "stone_bricks", quantity: 4 },
      { item_type_id: "cobblestone", quantity: 2 },
      { item_type_id: "glass_flask", quantity: 1 },
    ],
    output: { item_type_id: "fountain", quantity: 1 },
  },
} as const satisfies Partial<Record<CraftingRecipeId, ICraftingRecipeDefinition>>;
