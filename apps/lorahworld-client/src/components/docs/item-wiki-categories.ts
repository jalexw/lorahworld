// item-wiki-categories.ts
//
// The items page's sections: every item type filed under the first category
// whose test it passes, in the order below — what you fight, cast, read,
// wear, eat, drink and work with, then the blocks you place by their
// material, and last whatever does nothing in hand.

import { listBowDefinitions } from "@lorahworld/common/Archery";
import { getBlockTypeDefinition, type BlockMaterial } from "@lorahworld/common/Blocks";
import {
  listItemTypeDefinitions,
  type ItemTypeDefinition,
  type ItemUseAction,
} from "@lorahworld/common/Inventory";
import type { IWikiLink } from "./farming-wiki-links";
import { itemWikiAnchorId } from "./spell-wiki-stats";
import {
  groupWikiEntries,
  inPageWikiHref,
  wikiSectionAnchorId,
  type IWikiSection,
} from "./wiki-contents";

export const itemWikiCategoryIds = [
  "weapons",
  "spell_foci",
  "grimoires",
  "clothing",
  "food",
  "potions",
  "tools",
  "earth_blocks",
  "stone_blocks",
  "wood_blocks",
  "foliage_blocks",
  "materials",
] as const satisfies readonly string[];

export type ItemWikiCategoryId = (typeof itemWikiCategoryIds)[number];

export interface IItemWikiCategory {
  display_name: string;
  /** Whether an item belongs here (the first category it matches wins). */
  matches: (item: ItemTypeDefinition) => boolean;
}

function usedAs(...kinds: readonly ItemUseAction["kind"][]): IItemWikiCategory["matches"] {
  return (item) => item.use_action !== undefined && kinds.includes(item.use_action.kind);
}

function placesBlockOf(material: BlockMaterial): IItemWikiCategory["matches"] {
  return (item) =>
    item.use_action?.kind === "place_block" &&
    getBlockTypeDefinition(item.use_action.block_type).material === material;
}

/** Whether a bow shoots this item. */
function isBowAmmo(item: ItemTypeDefinition): boolean {
  return listBowDefinitions().some((bow) => bow.ammo_item_type_id === item.item_type_id);
}

export const ITEM_WIKI_CATEGORIES: Record<ItemWikiCategoryId, IItemWikiCategory> = {
  weapons: {
    display_name: "Weapons",
    matches: (item) => usedAs("melee", "bow")(item) || isBowAmmo(item),
  },
  spell_foci: { display_name: "Staves and wands", matches: usedAs("spell") },
  grimoires: { display_name: "Grimoires", matches: usedAs("study") },
  clothing: {
    display_name: "Clothing",
    matches: (item) => item.wearable !== undefined || usedAs("equip")(item),
  },
  food: { display_name: "Food", matches: usedAs("consume") },
  potions: { display_name: "Potions", matches: usedAs("drink") },
  tools: {
    display_name: "Tools and seeds",
    matches: (item) => usedAs("till", "plant", "shear", "fish")(item) || item.held_light !== undefined,
  },
  earth_blocks: { display_name: "Earth blocks", matches: placesBlockOf("earth") },
  stone_blocks: { display_name: "Stone blocks", matches: placesBlockOf("stone") },
  wood_blocks: { display_name: "Wood blocks", matches: placesBlockOf("wood") },
  foliage_blocks: { display_name: "Foliage blocks", matches: placesBlockOf("foliage") },
  materials: { display_name: "Materials", matches: () => true },
};

/** The category an item is filed under on the items page. */
export function getItemWikiCategoryId(item: ItemTypeDefinition): ItemWikiCategoryId {
  return (
    itemWikiCategoryIds.find((category) => ITEM_WIKI_CATEGORIES[category].matches(item)) ??
    "materials"
  );
}

/** Anchor id of a category's section on the items page: `items-stone-blocks`. */
export function itemWikiCategoryAnchorId(category: ItemWikiCategoryId): string {
  return wikiSectionAnchorId("items", category);
}

/** Every item type, filed under its category. */
export function listItemWikiSections(
  items: readonly ItemTypeDefinition[] = listItemTypeDefinitions(),
): IWikiSection<ItemTypeDefinition>[] {
  return groupWikiEntries(items, itemWikiCategoryIds, getItemWikiCategoryId).map(
    ({ key, entries }) => ({
      anchor_id: itemWikiCategoryAnchorId(key),
      title: ITEM_WIKI_CATEGORIES[key].display_name,
      entries,
    }),
  );
}

/** An item's chip in the items page's own index. */
export function itemContentsLink(item: ItemTypeDefinition): IWikiLink {
  return {
    href: inPageWikiHref(itemWikiAnchorId(item.item_type_id)),
    label: item.display_name,
    icon_path: item.icon_path,
  };
}
