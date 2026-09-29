// farming-wiki-stats.ts
//
// What the wiki's /docs/farming page says about each growing block, from
// the farming registry (`@lorahworld/common/Farming`): its kind, how it
// grows (`farm-growth-wiki-stats.ts`), how it is sown or placed, and its
// harvest (`farm-harvest-wiki-stats.ts`) — plus the anchors and the item
// look-ups the rest of the wiki links farming through.

import {
  TILLABLE_BLOCK_TYPES,
  TILLABLE_TERRAIN_TYPES,
  TILLED_SOIL_BLOCK_TYPE,
  type FarmBlockKind,
  type IFarmBlockDefinition,
} from "@lorahworld/common/Farming";
import { getBlockTypeDefinition, type BlockType } from "@lorahworld/common/Blocks";
import {
  listItemTypeDefinitions,
  type ItemTypeDefinition,
} from "@lorahworld/common/Inventory";
import type { WikiStat } from "./wiki-stat-list";
import { buildFarmGrowthBoostWikiStats, buildFarmGrowthWikiStats } from "./farm-growth-wiki-stats";
import { buildFarmHarvestWikiStats } from "./farm-harvest-wiki-stats";
import { formatList, formatTerrainTypeName } from "./stat-formatting";

/** The farming page's route. */
export const FARMING_WIKI_HREF = "/docs/farming" as const satisfies string;

/** Anchor id for a farm block's entry: `farming-wheat`, `farming-bee_hive`. */
export function farmBlockWikiAnchorId(block_type: BlockType): string {
  return `farming-${block_type.toLowerCase()}`;
}

/** Anchor ids for the farming page's own sections. */
export const FARMING_TILLING_WIKI_ANCHOR = "farming-tilling" as const satisfies string;
export const FARMING_WILD_HIVES_WIKI_ANCHOR = "farming-wild-hives" as const satisfies string;

export const FARM_BLOCK_KIND_LABELS: Readonly<Record<FarmBlockKind, string>> = {
  crop: "Crop",
  producer: "Producer",
};

/** The items that till the ground (a `till` use action). */
export function listTillingToolItems(): ItemTypeDefinition[] {
  return listItemTypeDefinitions().filter((item) => item.use_action?.kind === "till");
}

/** The seed items that sow a crop (a `plant` use action naming it). */
export function listSeedItemsForCrop(block_type: BlockType): ItemTypeDefinition[] {
  return listItemTypeDefinitions().filter(
    (item) => item.use_action?.kind === "plant" && item.use_action.block_type === block_type,
  );
}

/** The items that place a block (a `place_block` use action naming it). */
export function listItemsPlacingBlock(block_type: BlockType): ItemTypeDefinition[] {
  return listItemTypeDefinitions().filter(
    (item) => item.use_action?.kind === "place_block" && item.use_action.block_type === block_type,
  );
}

/** The items that put a farm block into the world: its seeds, or the item that places it. */
export function listItemsPuttingFarmBlock(definition: IFarmBlockDefinition): ItemTypeDefinition[] {
  return [
    ...listSeedItemsForCrop(definition.block_type),
    ...listItemsPlacingBlock(definition.block_type),
  ];
}

/** "Grass, Dirt or Dry grass ground, or the top of a Dirt Block": what a hoe tills. */
export function describeTillableGround(): string {
  const terrain: string = formatList(TILLABLE_TERRAIN_TYPES.map(formatTerrainTypeName), "or");
  const blocks: string = formatList(
    TILLABLE_BLOCK_TYPES.map((block_type) => getBlockTypeDefinition(block_type).display_name),
    "or",
  );
  return blocks ? `${terrain} ground, or the top of a ${blocks}` : `${terrain} ground`;
}

function itemNames(items: readonly ItemTypeDefinition[]): string {
  return formatList(items.map((item) => item.display_name), "or");
}

/** A farm block's kind, in a row. */
function describeFarmBlockKind(definition: IFarmBlockDefinition): WikiStat {
  const soil: string | null = definition.soil_block
    ? getBlockTypeDefinition(definition.soil_block).display_name
    : null;
  return {
    label: "Kind",
    value: FARM_BLOCK_KIND_LABELS[definition.kind],
    hint:
      definition.kind === "crop"
        ? `Sown from seed${soil ? ` on ${soil}` : ""}, it grows by itself stage by stage and is replanted when harvested`
        : "It fills by itself stage by stage, and is emptied when harvested",
  };
}

/** How a farm block gets into the world: the soil and seeds of a crop, the item that places it. */
function buildFarmBlockSourceWikiStats(definition: IFarmBlockDefinition): WikiStat[] {
  const stats: WikiStat[] = [];
  if (definition.soil_block) {
    const tools = listTillingToolItems();
    stats.push({
      label: "Sown on",
      value: getBlockTypeDefinition(definition.soil_block).display_name,
      hint:
        definition.soil_block === TILLED_SOIL_BLOCK_TYPE && tools.length > 0
          ? `Till the ground with a ${itemNames(tools)} first`
          : "Seeds are sown by right clicking it",
    });
  }
  const seeds = listSeedItemsForCrop(definition.block_type);
  if (seeds.length > 0) {
    stats.push({
      label: "Sown from",
      value: itemNames(seeds),
      hint: "Right click the soil with them in hand; each crop takes one",
    });
  }
  const placers = listItemsPlacingBlock(definition.block_type);
  if (placers.length > 0) {
    stats.push({
      label: "Placed from",
      value: itemNames(placers),
      hint: "Right click to set it down on the block grid, anywhere",
    });
  }
  return stats;
}

/** Everything the farming page shows for one growing block. */
export function buildFarmBlockWikiStats(definition: IFarmBlockDefinition): WikiStat[] {
  return [
    describeFarmBlockKind(definition),
    ...buildFarmGrowthWikiStats(definition),
    ...buildFarmGrowthBoostWikiStats(definition),
    ...buildFarmBlockSourceWikiStats(definition),
    ...buildFarmHarvestWikiStats(definition),
  ];
}
