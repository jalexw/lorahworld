// crafting-view.ts
//
// What the crafting dialog shows, worked out from the shared crafting
// rules (@lorahworld/common/Crafting) against the local inventory and the
// stations in reach: per recipe its output, each ingredient with how many
// are carried, the station it needs and whether one is near, how many
// times over it can be made now, and — when it cannot — why. The server
// decides for real (`craftItem`); this is the same rule read ahead of it.
// Pure: the dialog feeds it the stores' snapshots.

import {
  CRAFTING_CATEGORY_NAMES,
  checkCraftRecipe,
  countIngredientInSlots,
  craftingCategoryIds,
  getCraftingMaterialGroup,
  getCraftingStationDefinition,
  getIngredientItemTypeIds,
  getMaxCraftCount,
  isGroupIngredient,
  listCraftingRecipes,
  listCraftingRecipesInCategory,
  type CraftingCategoryId,
  type CraftingRecipeId,
  type CraftingStationId,
  type ICraftingRecipeDefinition,
  type TCraftRefusal,
  type TCraftingIngredient,
} from "@lorahworld/common/Crafting";
import {
  getItemTypeDefinition,
  type IInventoryItem,
  type ItemTypeId,
} from "@lorahworld/common/Inventory";
import { getSkillTreeDefinition } from "@lorahworld/common/SkillTrees";

type TSlots = readonly (IInventoryItem | null)[];

export interface ICraftingIngredientView {
  /** Stable within the recipe. */
  key: string;
  /** "Berries", or a group's "Any log". */
  label: string;
  /** The icon shown: the item's, or a group's first item's. */
  icon_path: string;
  /** How many accepted items are carried. */
  have: number;
  /** How many one craft uses. */
  need: number;
  satisfied: boolean;
  item_type_ids: readonly ItemTypeId[];
}

export interface ICraftingStationNeed {
  station_id: CraftingStationId;
  display_name: string;
  in_reach: boolean;
}

export interface ICraftingRecipeView {
  recipe_id: CraftingRecipeId;
  output_item_type_id: ItemTypeId;
  output_name: string;
  output_icon_path: string;
  output_quantity: number;
  /** The station it needs, or null for by hand. */
  station: ICraftingStationNeed | null;
  ingredients: ICraftingIngredientView[];
  /** How many times over it can be made right now (0 when it cannot). */
  max_crafts: number;
  /** Why it cannot be made even once, or null. */
  refusal: TCraftRefusal | null;
  /** What the dialog says about it: "Ready", "Stand by a workbench", … */
  status: string;
  /** The skill tree a craft trains and how much, or null. */
  trains: { tree_name: string; experience: number } | null;
  /** Whether it is a brew (its craft plays the brewing sound). */
  is_brew: boolean;
}

function ingredientView(
  ingredient: TCraftingIngredient,
  slots: TSlots,
  index: number,
): ICraftingIngredientView {
  const item_type_ids = getIngredientItemTypeIds(ingredient);
  const have: number = countIngredientInSlots(slots, ingredient);
  const label: string = isGroupIngredient(ingredient)
    ? getCraftingMaterialGroup(ingredient.group_id).display_name
    : getItemTypeDefinition(ingredient.item_type_id).display_name;
  return {
    key: `${index}:${isGroupIngredient(ingredient) ? ingredient.group_id : ingredient.item_type_id}`,
    label,
    icon_path: getItemTypeDefinition(item_type_ids[0]!).icon_path,
    have,
    need: ingredient.quantity,
    satisfied: have >= ingredient.quantity,
    item_type_ids,
  };
}

/** What the dialog says when a recipe cannot be made. */
export function describeCraftRefusal(
  refusal: TCraftRefusal | null,
  recipe: Pick<ICraftingRecipeDefinition, "station">,
): string {
  switch (refusal) {
    case null:
      return "Ready to craft";
    case "needs_station":
      return recipe.station
        ? `Stand by ${articled(getCraftingStationDefinition(recipe.station).display_name)}`
        : "Needs a station";
    case "missing_ingredients":
      return "Missing ingredients";
    case "no_room":
      return "No room in your inventory";
  }
}

/** "a workbench", "an alchemy table". */
function articled(name: string): string {
  return `${/^[aeiou]/i.test(name) ? "an" : "a"} ${name.toLowerCase()}`;
}

export function buildCraftingRecipeView(
  recipe: ICraftingRecipeDefinition,
  slots: TSlots,
  stations: readonly CraftingStationId[],
): ICraftingRecipeView {
  const output = getItemTypeDefinition(recipe.output.item_type_id);
  const max_crafts: number = getMaxCraftCount(slots, recipe, stations);
  const refusal: TCraftRefusal | null =
    max_crafts > 0 ? null : checkCraftRecipe(slots, recipe, stations);
  return {
    recipe_id: recipe.recipe_id,
    output_item_type_id: recipe.output.item_type_id,
    output_name: output.display_name,
    output_icon_path: output.icon_path,
    output_quantity: recipe.output.quantity,
    station: recipe.station
      ? {
          station_id: recipe.station,
          display_name: getCraftingStationDefinition(recipe.station).display_name,
          in_reach: stations.includes(recipe.station),
        }
      : null,
    ingredients: recipe.ingredients.map((ingredient, index) =>
      ingredientView(ingredient, slots, index),
    ),
    max_crafts,
    refusal,
    status: describeCraftRefusal(refusal, recipe),
    trains: recipe.training
      ? {
          tree_name: getSkillTreeDefinition(recipe.training.tree_id).display_name,
          experience: recipe.training.experience,
        }
      : null,
    is_brew: recipe.category === "potions",
  };
}

export interface ICraftingCategoryView {
  category: CraftingCategoryId;
  name: string;
  recipes: ICraftingRecipeView[];
  /** How many of its recipes can be made right now (the tab's badge). */
  craftable: number;
}

/** Every category's recipes as the dialog shows them. */
export function buildCraftingCategoryViews(
  slots: TSlots,
  stations: readonly CraftingStationId[],
): ICraftingCategoryView[] {
  return craftingCategoryIds.map((category) => {
    const recipes = listCraftingRecipesInCategory(category).map((recipe) =>
      buildCraftingRecipeView(recipe, slots, stations),
    );
    return {
      category,
      name: CRAFTING_CATEGORY_NAMES[category],
      recipes,
      craftable: recipes.filter((recipe) => recipe.max_crafts > 0).length,
    };
  });
}

/**
 * The tab the dialog opens on: the station's own `opens_on` (the
 * campfire's cooking), else the first category with a recipe made at the
 * station it was opened at (the alchemy table's potions), else the one it
 * was on.
 */
export function pickCraftingCategory(
  station: CraftingStationId | null,
  current: CraftingCategoryId,
): CraftingCategoryId {
  if (!station) {
    return current;
  }
  return (
    getCraftingStationDefinition(station).opens_on ??
    listCraftingRecipes().find((recipe) => recipe.station === station)?.category ??
    current
  );
}

/** "Near you: a workbench and a campfire", or what to do with none. */
export function describeStationsInReach(stations: readonly CraftingStationId[]): string {
  if (stations.length === 0) {
    return "No crafting station is near you: hand-made recipes only. Stand by a workbench, a campfire or an alchemy table for the rest.";
  }
  const names = stations.map((station) =>
    articled(getCraftingStationDefinition(station).display_name),
  );
  const listed: string =
    names.length === 1 ? names[0]! : `${names.slice(0, -1).join(", ")} and ${names.at(-1)!}`;
  return `Near you: ${listed}.`;
}
