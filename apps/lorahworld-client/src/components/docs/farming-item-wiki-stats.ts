// farming-item-wiki-stats.ts
//
// What the items page says about the farming kit, from the farming
// registry: a hoe's `till` (what ground it turns into soil), seeds'
// `plant` (the crop they sow, the soil it takes and how soon it ripens),
// a growing block's stage count, and which farm blocks an item belongs to
// (so the items page can link each to its entry on /docs/farming).

import {
  TILLED_SOIL_BLOCK_TYPE,
  getFarmBlockDefinition,
  getFarmBlockLastStage,
  getFarmBlockStageName,
  listCropsSownOn,
  listFarmBlockDefinitions,
  type IFarmBlockDefinition,
} from "@lorahworld/common/Farming";
import {
  BLOCK_INTERACTION_REACH,
  getBlockGrowthStageCount,
  getBlockTypeDefinition,
  type BlockType,
} from "@lorahworld/common/Blocks";
import type { ItemTypeDefinition } from "@lorahworld/common/Inventory";
import type { WikiStat } from "./wiki-stat-list";
import {
  describeFarmBlockStages,
  getFarmBlockBaseGrowthSeconds,
  getFarmBlockFastestGrowthSeconds,
} from "./farm-growth-wiki-stats";
import { describeTillableGround, listTillingToolItems } from "./farming-wiki-stats";
import { formatDistance, formatDuration, formatList } from "./stat-formatting";

/** A hoe's rows: the ground it tills and what that makes. */
export function buildTillWikiStats(): WikiStat[] {
  const soil: string = getBlockTypeDefinition(TILLED_SOIL_BLOCK_TYPE).display_name;
  const crops: string[] = listCropsSownOn(TILLED_SOIL_BLOCK_TYPE).map(
    (crop) => crop.display_name,
  );
  return [
    {
      label: "Tills",
      value: describeTillableGround(),
      hint: "Right click a level patch of it with nothing but grass or flowers standing there (they are brushed aside); left click mines like any tool",
    },
    {
      label: "Makes",
      value: soil,
      hint: crops.length > 0 ? `Sow ${formatList(crops)} on it` : "Ground ready for seeds",
    },
    { label: "Reach", value: formatDistance(BLOCK_INTERACTION_REACH) },
  ];
}

/** Seeds' rows: the crop they sow, the soil it needs and how soon it is ready. */
export function buildPlantWikiStats(block_type: BlockType): WikiStat[] {
  const crop: IFarmBlockDefinition | null = getFarmBlockDefinition(block_type);
  if (!crop) {
    return [{ label: "Sows", value: getBlockTypeDefinition(block_type).display_name }];
  }
  const soil: string | null = crop.soil_block
    ? getBlockTypeDefinition(crop.soil_block).display_name
    : null;
  const tools: string[] = listTillingToolItems().map((item) => item.display_name);
  const last: string = getFarmBlockStageName(crop, getFarmBlockLastStage(crop));
  return [
    {
      label: "Sows",
      value: crop.display_name,
      hint: `Right click ${soil ?? "the ground"} to sow one; it grows through ${crop.stage_names.length} stages (${describeFarmBlockStages(crop)}) and is harvested at the last`,
    },
    ...(soil
      ? [
          {
            label: "Sown on",
            value: soil,
            hint:
              crop.soil_block === TILLED_SOIL_BLOCK_TYPE && tools.length > 0
                ? `Till the ground with a ${formatList(tools, "or")} first`
                : "The block it grows from",
          },
        ]
      : []),
    {
      label: `${last} in`,
      value: formatDuration(getFarmBlockBaseGrowthSeconds(crop)),
      hint: `At the base pace; ${formatDuration(getFarmBlockFastestGrowthSeconds(crop))} with every boost at its most`,
    },
    { label: "Reach", value: formatDistance(BLOCK_INTERACTION_REACH) },
  ];
}

/** A growing block's stage count, for the item that places it (none for a block that never grows). */
export function buildGrowingBlockWikiStats(block_type: BlockType): WikiStat[] {
  const stages: number | null = getBlockGrowthStageCount(block_type);
  if (stages === null) {
    return [];
  }
  const farm: IFarmBlockDefinition | null = getFarmBlockDefinition(block_type);
  return [
    {
      label: "Growth stages",
      value: String(stages),
      hint: farm
        ? `${describeFarmBlockStages(farm)}; harvested at the last`
        : "It grows or fills stage by stage",
    },
  ];
}

/** Whether an item tills the ground (so the items page links it to the tilling section). */
export function isTillingToolItem(item: ItemTypeDefinition): boolean {
  return item.use_action?.kind === "till";
}

/**
 * The farm blocks an item belongs to: the crop its seeds sow, the growing
 * block it places, or the ones whose harvest yields it — registry order.
 */
export function listFarmBlocksForItem(item: ItemTypeDefinition): IFarmBlockDefinition[] {
  const use_action = item.use_action;
  return listFarmBlockDefinitions().filter(
    (definition) =>
      ((use_action?.kind === "plant" || use_action?.kind === "place_block") &&
        use_action.block_type === definition.block_type) ||
      definition.harvest.drops.some((drop) => drop.item_type_id === item.item_type_id),
  );
}
