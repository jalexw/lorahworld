// crafting-wiki-contents.ts
//
// The crafting page's index: the stations, each recipe category, the
// material groups and the potions, in the page's order.

import {
  CRAFTING_CATEGORY_NAMES,
  CRAFTING_MATERIAL_GROUPS,
  craftingCategoryIds,
  craftingMaterialGroupIds,
  listCraftingRecipesInCategory,
  listCraftingStationDefinitions,
  type CraftingCategoryId,
} from "@lorahworld/common/Crafting";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import { listPotionDefinitions } from "@lorahworld/common/Potions";
import {
  craftingRecipeWikiLink,
  craftingStationWikiAnchorId,
  CRAFTING_MATERIAL_GROUPS_WIKI_ANCHOR,
  CRAFTING_POTIONS_WIKI_ANCHOR,
  CRAFTING_STATIONS_WIKI_ANCHOR,
  listCraftingStationItems,
  materialGroupWikiAnchorId,
} from "./crafting-wiki-stats";
import { potionWikiAnchorId } from "./potion-wiki-stats";
import {
  inPageWikiHref,
  inPageWikiLink,
  wikiSectionAnchorId,
  type IWikiContentsGroup,
} from "./wiki-contents";

/** Anchor id of a recipe category's section on the crafting page: `recipes-potions`. */
export function craftingRecipeCategoryWikiAnchorId(category: CraftingCategoryId): string {
  return wikiSectionAnchorId("recipes", category);
}

/** The crafting page's index. */
export function listCraftingWikiContents(): IWikiContentsGroup[] {
  return [
    {
      title: "Stations",
      href: inPageWikiHref(CRAFTING_STATIONS_WIKI_ANCHOR),
      links: listCraftingStationDefinitions().map((station) => ({
        href: inPageWikiHref(craftingStationWikiAnchorId(station.station_id)),
        label: station.display_name,
        icon_path: listCraftingStationItems(station)[0]?.icon_path,
      })),
    },
    ...craftingCategoryIds.map((category) => ({
      title: CRAFTING_CATEGORY_NAMES[category],
      href: inPageWikiHref(craftingRecipeCategoryWikiAnchorId(category)),
      links: listCraftingRecipesInCategory(category).map((recipe) =>
        inPageWikiLink(craftingRecipeWikiLink(recipe)),
      ),
    })),
    {
      title: "Material groups",
      href: inPageWikiHref(CRAFTING_MATERIAL_GROUPS_WIKI_ANCHOR),
      links: craftingMaterialGroupIds.map((group_id) => ({
        href: inPageWikiHref(materialGroupWikiAnchorId(group_id)),
        label: CRAFTING_MATERIAL_GROUPS[group_id].display_name,
      })),
    },
    {
      title: "Potions",
      href: inPageWikiHref(CRAFTING_POTIONS_WIKI_ANCHOR),
      links: listPotionDefinitions().map((potion) => ({
        href: inPageWikiHref(potionWikiAnchorId(potion.potion_id)),
        label: potion.display_name,
        icon_path: getItemTypeDefinition(potion.item_type_id).icon_path,
      })),
    },
  ];
}
