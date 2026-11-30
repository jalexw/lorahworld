// Crafting — recipes that turn what a player carries into something new,
// by hand or at a station within reach (a workbench, a campfire, an
// alchemy table), resolved by the server (`craftItem`).

export { craftingStationIds, isCraftingStationId } from "./CraftingStationId";
export type { CraftingStationId } from "./CraftingStationId";
export type { ICraftingStationDefinition } from "./CraftingStationDefinition";
export {
  CRAFTING_STATIONS,
  getCraftingStationDefinition,
  listCraftingStationDefinitions,
  findCraftingStationForBlockType,
} from "./crafting-stations";
export {
  CRAFTING_STATION_REACH,
  CRAFTING_REACH_ORIGIN_HEIGHT,
  isCellWithinCraftingReach,
  findCraftingStationsInReach,
} from "./crafting-reach";
export type { TCraftingBlockLookup } from "./crafting-reach";
export {
  craftingMaterialGroupIds,
  CRAFTING_MATERIAL_GROUPS,
  getCraftingMaterialGroup,
} from "./CraftingMaterialGroup";
export type { CraftingMaterialGroupId, ICraftingMaterialGroup } from "./CraftingMaterialGroup";
export { craftingCategoryIds, CRAFTING_CATEGORY_NAMES } from "./CraftingCategory";
export type { CraftingCategoryId } from "./CraftingCategory";
export { craftingRecipeIds, isCraftingRecipeId } from "./CraftingRecipeId";
export type { CraftingRecipeId } from "./CraftingRecipeId";
export { isGroupIngredient } from "./CraftingRecipeDefinition";
export type {
  ICraftingRecipeDefinition,
  ICraftingItemIngredient,
  ICraftingGroupIngredient,
  ICraftingRecipeOutput,
  TCraftingIngredient,
} from "./CraftingRecipeDefinition";
export {
  CRAFTING_RECIPES,
  getCraftingRecipe,
  listCraftingRecipes,
  listCraftingRecipesInCategory,
  listCraftingRecipesAtStation,
  listRecipesMaking,
  listRecipesUsing,
} from "./recipe-registry";
export { MATERIAL_RECIPES } from "./recipes/material-recipes";
export { TOOL_RECIPES } from "./recipes/tool-recipes";
export { BUILDING_RECIPES } from "./recipes/building-recipes";
export { STATION_RECIPES } from "./recipes/station-recipes";
export { POTION_RECIPES } from "./recipes/potion-recipes";
export { WOOL_RECIPES } from "./recipes/wool-recipes";
export { DYE_RECIPES, DYE_RECIPE_OUTPUT_QUANTITY } from "./recipes/dye-recipes";
export {
  getIngredientItemTypeIds,
  countIngredientInSlots,
  takeIngredientFromSlots,
} from "./crafting-ingredients";
export {
  MAX_CRAFT_COUNT,
  hasCraftingStation,
  countCraftableFromIngredients,
  craftRecipe,
  checkCraftRecipe,
  getMaxCraftCount,
} from "./craft-recipe";
export type { TCraftRefusal, ICraftRecipeOptions, ICraftRecipeResult } from "./craft-recipe";
