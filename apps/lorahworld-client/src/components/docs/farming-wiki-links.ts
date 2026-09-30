// farming-wiki-links.ts
//
// The cross-links around farming, as plain data the pages turn into link
// chips: from a farm block's entry out to its items, the skills that scale
// its harvest, the flowers and weather that speed it up; and from an item's
// entry back in to the farming page.

import type { IFarmBlockDefinition } from "@lorahworld/common/Farming";
import {
  BLOCK_DROP_TABLES,
  getItemTypeDefinition,
  type ItemTypeDefinition,
  type ItemTypeId,
} from "@lorahworld/common/Inventory";
import { getBlockTypeDefinition } from "@lorahworld/common/Blocks";
import { getWeatherConditionDefinition } from "@lorahworld/common/Atmosphere";
import { itemWikiAnchorId } from "./spell-wiki-stats";
import { skillTreeWikiAnchorId, skillWikiAnchorId } from "./skill-wiki-stats";
import { weatherConditionWikiAnchorId } from "./atmosphere-wiki-stats";
import {
  FARMING_TILLING_WIKI_ANCHOR,
  FARMING_WIKI_HREF,
  farmBlockWikiAnchorId,
  listItemsPuttingFarmBlock,
} from "./farming-wiki-stats";
import { listFarmHarvestSkills, listHarvestTrainingTrees } from "./farm-harvest-wiki-stats";
import { isTillingToolItem, listFarmBlocksForItem } from "./farming-item-wiki-stats";

/** One link chip: where it goes, what it says, and an optional icon. */
export interface IWikiLink {
  href: string;
  label: string;
  icon_path?: string;
}

/** A link to an item's entry on the items page, with its icon. */
export function itemWikiLink(item: ItemTypeDefinition): IWikiLink {
  return {
    href: `/docs/items#${itemWikiAnchorId(item.item_type_id)}`,
    label: item.display_name,
    icon_path: item.icon_path,
  };
}

function uniqueItems(ids: readonly ItemTypeId[]): ItemTypeDefinition[] {
  return [...new Set(ids)].map(getItemTypeDefinition);
}

/** The items that sow or place a farm block. */
export function listFarmBlockSourceLinks(definition: IFarmBlockDefinition): IWikiLink[] {
  return listItemsPuttingFarmBlock(definition).map(itemWikiLink);
}

/** Every item a farm block's harvest can yield, each once. */
export function listFarmHarvestItemLinks(definition: IFarmBlockDefinition): IWikiLink[] {
  return uniqueItems(definition.harvest.drops.map((drop) => drop.item_type_id)).map(itemWikiLink);
}

/** The trees a harvest trains, then the skills that scale it, on the skills page. */
export function listFarmHarvestSkillLinks(definition: IFarmBlockDefinition): IWikiLink[] {
  return [
    ...listHarvestTrainingTrees().map((tree) => ({
      href: `/docs/skills#${skillTreeWikiAnchorId(tree.tree_id)}`,
      label: `${tree.display_name} tree`,
    })),
    ...listFarmHarvestSkills(definition).map((skill) => ({
      href: `/docs/skills#${skillWikiAnchorId(skill.skill_id)}`,
      label: skill.display_name,
    })),
  ];
}

/**
 * What a farm block's boosts look for: the blocks it counts (linked to the
 * item each drops) and the weather it likes.
 */
export function listFarmGrowthBoostLinks(definition: IFarmBlockDefinition): IWikiLink[] {
  return definition.boosts.flatMap((boost): IWikiLink[] => {
    if (boost.kind === "nearby_blocks") {
      return boost.block_types.map((block_type) => {
        const item_type_id: ItemTypeId | undefined = BLOCK_DROP_TABLES[block_type][0]?.item_type_id;
        return item_type_id
          ? itemWikiLink(getItemTypeDefinition(item_type_id))
          : { href: FARMING_WIKI_HREF, label: getBlockTypeDefinition(block_type).display_name };
      });
    }
    if (boost.kind === "weather") {
      return [
        {
          href: `/docs/atmospheres#${weatherConditionWikiAnchorId(boost.weather)}`,
          label: getWeatherConditionDefinition(boost.weather).display_name,
        },
      ];
    }
    return [];
  });
}

/**
 * Where an item's entry links into the farming page: the tilling section
 * for a hoe, and the entry of every farm block it sows, places or is
 * harvested from.
 */
export function listFarmingLinksForItem(item: ItemTypeDefinition): IWikiLink[] {
  return [
    ...(isTillingToolItem(item)
      ? [{ href: `${FARMING_WIKI_HREF}#${FARMING_TILLING_WIKI_ANCHOR}`, label: "Tilling" }]
      : []),
    ...listFarmBlocksForItem(item).map((definition) => ({
      href: `${FARMING_WIKI_HREF}#${farmBlockWikiAnchorId(definition.block_type)}`,
      label: definition.display_name,
    })),
  ];
}
