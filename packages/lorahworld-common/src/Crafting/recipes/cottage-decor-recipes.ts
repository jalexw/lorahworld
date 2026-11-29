// cottage-decor-recipes.ts
//
// The cottagecore decorations (see `@/Blocks/cottage-decor-block-types.ts`)
// and the white picket fence. By hand: candles rolled from honey's beeswax
// round a straw wick, a picnic basket woven from wheat straw, a patchwork
// quilt stitched from sheared wool and a picnic blanket from straw, both
// dyed with flowers. At a
// workbench: the pantry shelf (planks, flasks for jars and berries for the
// jam), the crockery dresser (planks and clay fired for plates), the tea
// table (planks, sticks and a little clay for the tea set), the rose
// trellis (sticks and roses) and the picket fence (birch planks and sticks).

import type { ICraftingRecipeDefinition } from "../CraftingRecipeDefinition";
import type { CraftingRecipeId } from "../CraftingRecipeId";

export const COTTAGE_DECOR_RECIPES = {
  pantry_shelf: {
    recipe_id: "pantry_shelf",
    category: "decor",
    station: "workbench",
    ingredients: [
      { item_type_id: "oak_planks", quantity: 4 },
      { item_type_id: "glass_flask", quantity: 2 },
      { item_type_id: "berries", quantity: 2 },
    ],
    output: { item_type_id: "pantry_shelf", quantity: 1 },
  },
  crockery_dresser: {
    recipe_id: "crockery_dresser",
    category: "decor",
    station: "workbench",
    ingredients: [
      { item_type_id: "oak_planks", quantity: 4 },
      { item_type_id: "clay_bricks", quantity: 2 },
    ],
    output: { item_type_id: "crockery_dresser", quantity: 1 },
  },
  patchwork_quilt: {
    recipe_id: "patchwork_quilt",
    category: "decor",
    station: null,
    ingredients: [
      { item_type_id: "wool", quantity: 4 },
      { group_id: "flowers", quantity: 2 },
    ],
    output: { item_type_id: "patchwork_quilt", quantity: 2 },
  },
  picnic_blanket: {
    recipe_id: "picnic_blanket",
    category: "decor",
    station: null,
    ingredients: [
      { item_type_id: "wheat", quantity: 3 },
      { group_id: "red_flowers", quantity: 1 },
    ],
    output: { item_type_id: "picnic_blanket", quantity: 2 },
  },
  candles: {
    recipe_id: "candles",
    category: "decor",
    station: null,
    ingredients: [
      { item_type_id: "honey", quantity: 1 },
      { item_type_id: "wheat", quantity: 1 },
    ],
    output: { item_type_id: "candles", quantity: 2 },
  },
  picnic_basket: {
    recipe_id: "picnic_basket",
    category: "decor",
    station: null,
    ingredients: [
      { item_type_id: "wheat", quantity: 5 },
      { item_type_id: "tree_stick", quantity: 1 },
    ],
    output: { item_type_id: "picnic_basket", quantity: 1 },
  },
  tea_table: {
    recipe_id: "tea_table",
    category: "decor",
    station: "workbench",
    ingredients: [
      { item_type_id: "oak_planks", quantity: 2 },
      { item_type_id: "tree_stick", quantity: 3 },
      { item_type_id: "clay_bricks", quantity: 1 },
    ],
    output: { item_type_id: "tea_table", quantity: 1 },
  },
  rose_trellis: {
    recipe_id: "rose_trellis",
    category: "decor",
    station: "workbench",
    ingredients: [
      { item_type_id: "tree_stick", quantity: 4 },
      { item_type_id: "rose", quantity: 2 },
    ],
    output: { item_type_id: "rose_trellis", quantity: 2 },
  },
  white_picket_fence: {
    recipe_id: "white_picket_fence",
    category: "building",
    station: "workbench",
    ingredients: [
      { item_type_id: "birch_planks", quantity: 2 },
      { item_type_id: "tree_stick", quantity: 2 },
    ],
    output: { item_type_id: "white_picket_fence", quantity: 3 },
  },
} as const satisfies Partial<Record<CraftingRecipeId, ICraftingRecipeDefinition>>;
