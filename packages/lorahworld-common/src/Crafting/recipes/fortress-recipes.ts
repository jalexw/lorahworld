// fortress-recipes.ts
//
// The castle blocks that can be made (see
// `@/Blocks/fortress-block-types.ts`); the portcullis, the heraldic banner,
// the suit of armour, ivy and cobwebs are only ever found, in the abandoned
// castles (armour worn is never used up as an ingredient, and nothing else
// is iron). At a workbench: mossy stone bricks (stone bricks and a mossy
// boulder's stone, the moss worked into the joints), chiseled stone bricks
// (two bricks carved into one), the arrow slit (a loophole cut through a
// brick) and the weapon rack (planks and sticks). At a campfire: cracked
// stone bricks, stone bricks heated until they split.

import type { ICraftingRecipeDefinition } from "../CraftingRecipeDefinition";
import type { CraftingRecipeId } from "../CraftingRecipeId";

export const FORTRESS_RECIPES = {
  mossy_stone_bricks: {
    recipe_id: "mossy_stone_bricks",
    category: "building",
    station: "workbench",
    ingredients: [
      { item_type_id: "stone_bricks", quantity: 4 },
      { item_type_id: "mossy_stone_block", quantity: 1 },
    ],
    output: { item_type_id: "mossy_stone_bricks", quantity: 4 },
  },
  cracked_stone_bricks: {
    recipe_id: "cracked_stone_bricks",
    category: "building",
    station: "campfire",
    ingredients: [{ item_type_id: "stone_bricks", quantity: 4 }],
    output: { item_type_id: "cracked_stone_bricks", quantity: 4 },
  },
  chiseled_stone_bricks: {
    recipe_id: "chiseled_stone_bricks",
    category: "building",
    station: "workbench",
    ingredients: [{ item_type_id: "stone_bricks", quantity: 2 }],
    output: { item_type_id: "chiseled_stone_bricks", quantity: 1 },
  },
  arrow_slit: {
    recipe_id: "arrow_slit",
    category: "building",
    station: "workbench",
    ingredients: [{ item_type_id: "stone_bricks", quantity: 1 }],
    output: { item_type_id: "arrow_slit", quantity: 1 },
  },
  weapon_rack: {
    recipe_id: "weapon_rack",
    category: "decor",
    station: "workbench",
    ingredients: [
      { item_type_id: "oak_planks", quantity: 3 },
      { item_type_id: "tree_stick", quantity: 4 },
    ],
    output: { item_type_id: "weapon_rack", quantity: 1 },
  },
} as const satisfies Partial<Record<CraftingRecipeId, ICraftingRecipeDefinition>>;
