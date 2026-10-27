// crafting-wiki-stats.ts
//
// What the wiki says about crafting (`@lorahworld/common/Crafting`): the
// anchors of the crafting page, a recipe's stats (what it makes and uses,
// where it is made, what it trains), its ingredients as link chips, the
// stations and the blocks they are, and the material groups — every
// number read from the registries, so a new recipe documents itself.

import {
  CRAFTING_STATION_REACH,
  getCraftingMaterialGroup,
  getCraftingStationDefinition,
  getIngredientItemTypeIds,
  isGroupIngredient,
  listCraftingRecipesAtStation,
  type CraftingMaterialGroupId,
  type CraftingRecipeId,
  type CraftingStationId,
  type ICraftingRecipeDefinition,
  type ICraftingStationDefinition,
  type TCraftingIngredient,
} from "@lorahworld/common/Crafting";
import { getItemTypeDefinition, type ItemTypeDefinition } from "@lorahworld/common/Inventory";
import { getSkillTreeDefinition } from "@lorahworld/common/SkillTrees";
import type { WikiStat } from "./wiki-stat-list";
import { formatDistance, formatNumber } from "./stat-formatting";
import { itemWikiAnchorId } from "./spell-wiki-links";
import { listItemsPlacingBlock } from "./farming-wiki-stats";
import type { IWikiLink } from "./farming-wiki-links";

export const CRAFTING_WIKI_HREF = "/docs/crafting" as const satisfies string;

/** The crafting page's sections. */
export const CRAFTING_STATIONS_WIKI_ANCHOR = "stations" as const satisfies string;
export const CRAFTING_MATERIAL_GROUPS_WIKI_ANCHOR = "material-groups" as const satisfies string;
export const CRAFTING_POTIONS_WIKI_ANCHOR = "potions" as const satisfies string;

/** Anchor id for a recipe's entry: `recipe-tree-sticks`. */
export function craftingRecipeWikiAnchorId(recipe_id: CraftingRecipeId): string {
  return `recipe-${recipe_id.replaceAll("_", "-")}`;
}

export function craftingRecipeWikiHref(recipe_id: CraftingRecipeId): string {
  return `${CRAFTING_WIKI_HREF}#${craftingRecipeWikiAnchorId(recipe_id)}`;
}

/** Anchor id for a station's entry: `station-workbench`. */
export function craftingStationWikiAnchorId(station_id: CraftingStationId): string {
  return `station-${station_id}`;
}

export function craftingStationWikiHref(station_id: CraftingStationId): string {
  return `${CRAFTING_WIKI_HREF}#${craftingStationWikiAnchorId(station_id)}`;
}

/** Anchor id for a material group's entry: `material-group-logs`. */
export function materialGroupWikiAnchorId(group_id: CraftingMaterialGroupId): string {
  return `material-group-${group_id}`;
}

/** What a recipe is called: its output, with how many a craft makes ("Tree Stick ×4"). */
export function describeCraftingRecipe(recipe: ICraftingRecipeDefinition): string {
  const name: string = getItemTypeDefinition(recipe.output.item_type_id).display_name;
  return recipe.output.quantity > 1 ? `${name} ×${recipe.output.quantity}` : name;
}

/** One ingredient in words: "2 × Berries", "1 × Any log". */
export function describeCraftingIngredient(ingredient: TCraftingIngredient): string {
  const name: string = isGroupIngredient(ingredient)
    ? getCraftingMaterialGroup(ingredient.group_id).display_name
    : getItemTypeDefinition(ingredient.item_type_id).display_name;
  return `${ingredient.quantity} × ${name}`;
}

/** Where a recipe is made, in words. */
export function describeCraftingRecipeStation(recipe: ICraftingRecipeDefinition): string {
  return recipe.station === null
    ? "By hand, anywhere"
    : `At a ${getCraftingStationDefinition(recipe.station).display_name.toLowerCase()}`;
}

/** An ingredient as a link chip: to its item's entry, or to its group's. */
export function craftingIngredientWikiLink(ingredient: TCraftingIngredient): IWikiLink {
  const label: string = describeCraftingIngredient(ingredient);
  if (isGroupIngredient(ingredient)) {
    const first = getIngredientItemTypeIds(ingredient)[0];
    return {
      href: `${CRAFTING_WIKI_HREF}#${materialGroupWikiAnchorId(ingredient.group_id)}`,
      label,
      ...(first ? { icon_path: getItemTypeDefinition(first).icon_path } : {}),
    };
  }
  const item = getItemTypeDefinition(ingredient.item_type_id);
  return { href: `/docs/items#${itemWikiAnchorId(item.item_type_id)}`, label, icon_path: item.icon_path };
}

/** A recipe as a link chip to its entry on the crafting page, with its output's icon. */
export function craftingRecipeWikiLink(recipe: ICraftingRecipeDefinition): IWikiLink {
  return {
    href: craftingRecipeWikiHref(recipe.recipe_id),
    label: describeCraftingRecipe(recipe),
    icon_path: getItemTypeDefinition(recipe.output.item_type_id).icon_path,
  };
}

/** What a recipe makes and uses, where it is made and what it trains. */
export function buildCraftingRecipeWikiStats(recipe: ICraftingRecipeDefinition): WikiStat[] {
  const stats: WikiStat[] = [
    {
      label: "Makes",
      value: `${recipe.output.quantity} × ${getItemTypeDefinition(recipe.output.item_type_id).display_name}`,
      hint: "Each craft; up to a stack's worth of crafts can be asked for at once",
    },
    {
      label: "Uses",
      value: recipe.ingredients.map(describeCraftingIngredient).join(", "),
      hint: "Taken from your pockets each craft — the backpack first, the hotbar last",
    },
    {
      label: "Made",
      value: describeCraftingRecipeStation(recipe),
      hint:
        recipe.station === null
          ? "Open the crafting dialog wherever you stand"
          : `Stand within ${formatDistance(CRAFTING_STATION_REACH)} of one`,
    },
  ];
  if (recipe.training) {
    stats.push({
      label: "Trains",
      value: `${getSkillTreeDefinition(recipe.training.tree_id).display_name}, ${formatNumber(recipe.training.experience)} experience`,
      hint: "Each craft earns it",
    });
  }
  return stats;
}

/** The items that place a station's blocks (a workbench item for the workbench). */
export function listCraftingStationItems(station: ICraftingStationDefinition): ItemTypeDefinition[] {
  return station.block_types.flatMap((block_type) => listItemsPlacingBlock(block_type));
}

/** What a station is, and how much is made at it. */
export function buildCraftingStationWikiStats(station: ICraftingStationDefinition): WikiStat[] {
  const items: ItemTypeDefinition[] = listCraftingStationItems(station);
  return [
    {
      label: "Placed from",
      value: items.length > 0 ? items.map((item) => item.display_name).join(", ") : "—",
      hint: "Place it like any block, then right click it to open the crafting dialog on its recipes",
    },
    {
      label: "Reach",
      value: formatDistance(CRAFTING_STATION_REACH),
      hint: "How near it you must stand, measured from your chest to the block's centre",
    },
    {
      label: "Recipes",
      value: String(listCraftingRecipesAtStation(station.station_id).length),
    },
  ];
}
