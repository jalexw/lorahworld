// The crafting recipe registry, assembled from `recipes/`.

import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { CraftingCategoryId } from "./CraftingCategory";
import type { ICraftingRecipeDefinition } from "./CraftingRecipeDefinition";
import { craftingRecipeIds, type CraftingRecipeId } from "./CraftingRecipeId";
import type { CraftingStationId } from "./CraftingStationId";
import { getIngredientItemTypeIds } from "./crafting-ingredients";
import { MATERIAL_RECIPES } from "./recipes/material-recipes";
import { TOOL_RECIPES } from "./recipes/tool-recipes";
import { BUILDING_RECIPES } from "./recipes/building-recipes";
import { STATION_RECIPES } from "./recipes/station-recipes";
import { POTION_RECIPES } from "./recipes/potion-recipes";
import { DECOR_RECIPES } from "./recipes/decor-recipes";
import { COOKING_RECIPES } from "./recipes/cooking-recipes";
import { VILLAGE_RECIPES } from "./recipes/village-recipes";
import { COTTAGE_DECOR_RECIPES } from "./recipes/cottage-decor-recipes";
import { FORTRESS_RECIPES } from "./recipes/fortress-recipes";
import { YARD_RECIPES } from "./recipes/yard-recipes";
import { CLOTHING_RECIPES } from "./recipes/clothing-recipes";
import { WOOL_RECIPES } from "./recipes/wool-recipes";
import { DYE_RECIPES } from "./recipes/dye-recipes";
import { FISHING_RECIPES } from "./recipes/fishing-recipes";

export const CRAFTING_RECIPES: Record<CraftingRecipeId, ICraftingRecipeDefinition> = {
  ...MATERIAL_RECIPES,
  ...TOOL_RECIPES,
  ...BUILDING_RECIPES,
  ...DECOR_RECIPES,
  ...VILLAGE_RECIPES,
  ...COTTAGE_DECOR_RECIPES,
  ...FORTRESS_RECIPES,
  ...YARD_RECIPES,
  ...CLOTHING_RECIPES,
  ...WOOL_RECIPES,
  ...DYE_RECIPES,
  ...STATION_RECIPES,
  ...COOKING_RECIPES,
  ...POTION_RECIPES,
  ...FISHING_RECIPES,
};

export function getCraftingRecipe(recipe_id: CraftingRecipeId): ICraftingRecipeDefinition {
  const recipe = CRAFTING_RECIPES[recipe_id];
  if (!recipe) {
    throw new Error(`Unknown crafting recipe: '${String(recipe_id)}'`);
  }
  return recipe;
}

/** Every recipe, in registry order. */
export function listCraftingRecipes(): readonly ICraftingRecipeDefinition[] {
  return craftingRecipeIds.map((recipe_id) => getCraftingRecipe(recipe_id));
}

export function listCraftingRecipesInCategory(
  category: CraftingCategoryId,
): readonly ICraftingRecipeDefinition[] {
  return listCraftingRecipes().filter((recipe) => recipe.category === category);
}

/** The recipes made at a station (null: by hand). */
export function listCraftingRecipesAtStation(
  station: CraftingStationId | null,
): readonly ICraftingRecipeDefinition[] {
  return listCraftingRecipes().filter((recipe) => recipe.station === station);
}

/** The recipes that make an item ("Crafted from" on the wiki). */
export function listRecipesMaking(item_type_id: ItemTypeId): readonly ICraftingRecipeDefinition[] {
  return listCraftingRecipes().filter((recipe) => recipe.output.item_type_id === item_type_id);
}

/** The recipes an item goes into, alone or as one of a group ("Used in"). */
export function listRecipesUsing(item_type_id: ItemTypeId): readonly ICraftingRecipeDefinition[] {
  return listCraftingRecipes().filter((recipe) =>
    recipe.ingredients.some((ingredient) =>
      getIngredientItemTypeIds(ingredient).includes(item_type_id),
    ),
  );
}
