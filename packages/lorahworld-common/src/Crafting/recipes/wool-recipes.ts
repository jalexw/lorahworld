// wool-recipes.ts
//
// What the shepherd makes: the shears that wool is cut with — two knapped
// stone blades sprung on a stick, at a workbench — and the bed, a frame of
// any planks with a woollen mattress and blanket, also at a workbench. The
// knit cap (`clothing-recipes.ts`), the patchwork quilt
// (`cottage-decor-recipes.ts`) and the woven rug (`decor-recipes.ts`) are
// made from wool too.

import type { ICraftingRecipeDefinition } from "../CraftingRecipeDefinition";
import type { CraftingRecipeId } from "../CraftingRecipeId";

export const WOOL_RECIPES = {
  shears: {
    recipe_id: "shears",
    category: "tools",
    station: "workbench",
    ingredients: [
      { item_type_id: "stones", quantity: 2 },
      { item_type_id: "tree_stick", quantity: 1 },
    ],
    output: { item_type_id: "shears", quantity: 1 },
  },
  bed: {
    recipe_id: "bed",
    category: "decor",
    station: "workbench",
    ingredients: [
      { item_type_id: "wool", quantity: 3 },
      { group_id: "planks", quantity: 3 },
    ],
    output: { item_type_id: "bed", quantity: 1 },
  },
} as const satisfies Partial<Record<CraftingRecipeId, ICraftingRecipeDefinition>>;
