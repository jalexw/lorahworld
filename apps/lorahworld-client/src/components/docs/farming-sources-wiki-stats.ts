// farming-sources-wiki-stats.ts
//
// The farming page's "getting started" sections, from the registries:
// tilling (the tilling rules in `@lorahworld/common/Farming`), where the
// farming kit is found (the block drop tables, mob loot and harvests, the
// way the items page's "Dropped by" / "Carried by" rows are), and the trees
// wild bee hives hang in (each tree kind's `bee_hive_chance`).

import {
  TILLED_SOIL_BLOCK_TYPE,
  isClearedByTilling,
  listCropsSownOn,
  listFarmBlockDefinitions,
} from "@lorahworld/common/Farming";
import {
  BLOCK_INTERACTION_REACH,
  BLOCK_TYPES,
  getBlockTypeDefinition,
} from "@lorahworld/common/Blocks";
import {
  BLOCK_DROP_TABLES,
  type ItemTypeDefinition,
} from "@lorahworld/common/Inventory";
import {
  TREE_KINDS,
  TREE_KIND_DEFINITIONS,
  listBiomeDefinitions,
  type IBiomeDefinition,
  type ITreeKindDefinition,
  type TreeKind,
} from "@lorahworld/common/ChunkTerrainGenerator";
import type { WikiStat } from "./wiki-stat-list";
import { describeBlockDropSource, listBlocksDroppingItem } from "./block-item-wiki-stats";
import { describeItemDrop, listMobsDroppingItem } from "./mob-loot-wiki-stats";
import { listFarmHarvestsDroppingItem } from "./farm-harvest-wiki-stats";
import {
  describeTillableGround,
  listItemsPuttingFarmBlock,
  listTillingToolItems,
} from "./farming-wiki-stats";
import { formatDistance, formatList, formatPercent } from "./stat-formatting";

/** The tilling rules, in rows. */
export function buildTillingWikiStats(): WikiStat[] {
  const soil = getBlockTypeDefinition(TILLED_SOIL_BLOCK_TYPE);
  const cleared = BLOCK_TYPES.filter(isClearedByTilling).map(getBlockTypeDefinition);
  const crops: string[] = listCropsSownOn(TILLED_SOIL_BLOCK_TYPE).map((crop) => crop.display_name);
  const soilDrops = BLOCK_DROP_TABLES[TILLED_SOIL_BLOCK_TYPE];
  return [
    {
      label: "Tilled with",
      value: formatList(listTillingToolItems().map((item) => item.display_name), "or"),
      hint: `Right click the ground with it, within ${formatDistance(BLOCK_INTERACTION_REACH)}`,
    },
    {
      label: "Tills",
      value: describeTillableGround(),
      hint: "A level patch of that ground (not a slope), or the top of such a block, with the cell above it free",
    },
    {
      label: "Brushes aside",
      value: `${cleared.length} kinds of undergrowth`,
      hint: `${formatList(cleared.slice(0, 3).map((block) => block.display_name))} and the like standing in the cell are cleared first, dropping what breaking them would`,
    },
    {
      label: "Makes",
      value: soil.display_name,
      hint: crops.length > 0 ? `Sow ${formatList(crops)} on it` : "Ground ready for seeds",
    },
    {
      label: `${soil.display_name} drops`,
      value:
        soilDrops.length > 0
          ? soilDrops.map((entry) => describeBlockDropSource(soil, entry)).join(", ")
          : "Nothing",
      hint: "Break it and the ground grasses over again; the ground under it is untouched",
    },
  ];
}

/**
 * The items a farm starts from, in registry order: the tools that till,
 * then what puts each growing block into the world (its seeds, or the item
 * that places it).
 */
export function listFarmingStarterItems(): ItemTypeDefinition[] {
  const items: ItemTypeDefinition[] = [
    ...listTillingToolItems(),
    ...listFarmBlockDefinitions().flatMap(listItemsPuttingFarmBlock),
  ];
  return items.filter(
    (item, index) => items.findIndex((other) => other.item_type_id === item.item_type_id) === index,
  );
}

/**
 * "Break Tall Grass (13% chance); Slay Goblin (1–3, 30% chance); Harvest
 * Wheat (1–2, 75% chance)": everywhere an item turns up.
 */
export function describeFarmingItemSources(item: ItemTypeDefinition): string {
  const id = item.item_type_id;
  const groups: [string, string[]][] = [
    ["Break", listBlocksDroppingItem(id).map(({ block, entry }) => describeBlockDropSource(block, entry))],
    ["Slay", listMobsDroppingItem(id).map(({ mob, entry }) => describeItemDrop(mob.display_name, entry))],
    [
      "Harvest",
      listFarmHarvestsDroppingItem(id).map(({ definition, entry }) =>
        describeItemDrop(definition.display_name, entry),
      ),
    ],
  ];
  const found: string[] = groups
    .filter(([, sources]) => sources.length > 0)
    .map(([verb, sources]) => `${verb} ${sources.join(", ")}`);
  return found.length > 0 ? found.join("; ") : "Nowhere yet";
}

/** One row per starter item: where to find it. */
export function buildFarmingItemSourceWikiStats(): WikiStat[] {
  return listFarmingStarterItems().map((item) => ({
    label: item.display_name,
    value: describeFarmingItemSources(item),
  }));
}

/** The biomes whose woods include a tree kind. */
export function listBiomesGrowingTreeKind(kind: TreeKind): IBiomeDefinition[] {
  return listBiomeDefinitions().filter((biome) =>
    (biome.trees?.kinds ?? []).some((entry) => entry.kind === kind && entry.weight > 0),
  );
}

/** The tree kinds wild bee hives hang in, with how often and where they grow. */
export function listWildHiveTreeKinds(): {
  definition: ITreeKindDefinition<TreeKind>;
  chance: number;
  biomes: IBiomeDefinition[];
}[] {
  return TREE_KINDS.map((kind) => TREE_KIND_DEFINITIONS[kind])
    .filter((definition) => (definition.bee_hive_chance ?? 0) > 0)
    .map((definition) => ({
      definition,
      chance: definition.bee_hive_chance ?? 0,
      biomes: listBiomesGrowingTreeKind(definition.kind),
    }));
}

/** One row per tree kind bees nest in: "Oak — 20% of trees". */
export function buildWildHiveWikiStats(): WikiStat[] {
  return listWildHiveTreeKinds().map(({ definition, chance, biomes }) => ({
    label: definition.display_name,
    value: `${formatPercent(chance)} of trees`,
    hint:
      biomes.length > 0
        ? `Grows in ${formatList(biomes.map((biome) => biome.display_name))}`
        : "Grows in no biome yet",
  }));
}
