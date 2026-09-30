import { describe, expect, test } from "bun:test";
import {
  BEE_HIVE_FARM_BLOCK,
  BEE_HIVE_MAX_FLOWER_BONUS,
  BEE_HIVE_STAGE_GROWTH_SECONDS,
  MAX_DOUBLE_HARVEST_CHANCE,
  NEUTRAL_HARVEST_MODIFIERS,
  TILLABLE_BLOCK_TYPES,
  TILLABLE_TERRAIN_TYPES,
  WHEAT_FARM_BLOCK,
  WHEAT_RAIN_BONUS,
  WHEAT_STAGE_GROWTH_SECONDS,
  WHEAT_WATER_BONUS,
  WHEAT_WATER_MAX_DEPTH,
  WHEAT_WATER_RADIUS,
  estimateFarmGrowthSeconds,
  getMaxFarmGrowthMultiplier,
  harvestModifiersFromTotals,
  listFarmBlockDefinitions,
  rollFarmHarvest,
  type HarvestYieldKind,
} from "@lorahworld/common/Farming";
import { FLOWER_BLOCK_TYPES, getBlockTypeDefinition } from "@lorahworld/common/Blocks";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import {
  GOBLIN_HOE_DROP_CHANCE,
} from "@lorahworld/common/Combat";
import {
  createEmptySkillModifierTotals,
} from "@lorahworld/common/SkillTrees";
import { TREE_KINDS, TREE_KIND_DEFINITIONS } from "@lorahworld/common/ChunkTerrainGenerator";
import type { WikiStat } from "./wiki-stat-list";
import {
  buildFarmBlockWikiStats,
  describeTillableGround,
  farmBlockWikiAnchorId,
} from "./farming-wiki-stats";
import { describeFarmBlockStages } from "./farm-growth-wiki-stats";
import {
  HARVEST_YIELD_MODIFIERS,
  describeFarmHarvestDrops,
  listDoubledHarvestDrops,
  listFarmHarvestSkills,
  listFarmHarvestsDroppingItem,
  listHarvestTrainingTrees,
} from "./farm-harvest-wiki-stats";
import {
  buildTillingWikiStats,
  buildWildHiveWikiStats,
  describeFarmingItemSources,
  listFarmingStarterItems,
  listWildHiveTreeKinds,
} from "./farming-sources-wiki-stats";
import {
  listFarmBlockSourceLinks,
  listFarmGrowthBoostLinks,
  listFarmHarvestSkillLinks,
  listFarmingLinksForItem,
} from "./farming-wiki-links";
import { formatDuration, formatTerrainTypeName } from "./stat-formatting";

function stat(stats: readonly WikiStat[], label: string): WikiStat {
  const found: WikiStat | undefined = stats.find((candidate) => candidate.label === label);
  if (!found) {
    throw new Error(`No stat labelled '${label}'!`);
  }
  return found;
}

describe("farm block entries", () => {
  test("every farm block documents itself under its own anchor", () => {
    const anchors = new Set<string>();
    for (const definition of listFarmBlockDefinitions()) {
      const stats = buildFarmBlockWikiStats(definition);
      expect(stat(stats, "Stages").value).toBe(describeFarmBlockStages(definition));
      expect(stat(stats, "Each stage").value).toBe(formatDuration(definition.stage_growth_seconds));
      expect(stat(stats, "First to last stage").value).toBe(
        formatDuration(estimateFarmGrowthSeconds(definition, 0, 1)),
      );
      expect(stat(stats, "At the fastest").value).toBe(
        formatDuration(
          estimateFarmGrowthSeconds(definition, 0, getMaxFarmGrowthMultiplier(definition)),
        ),
      );
      expect(stat(stats, "Harvest").value).toBe(definition.harvest.action_name);
      expect(stat(stats, "Botany experience").value).toBe(
        `${definition.harvest.experience} per harvest`,
      );
      anchors.add(farmBlockWikiAnchorId(definition.block_type));
    }
    expect(anchors.size).toBe(listFarmBlockDefinitions().length);
    expect(farmBlockWikiAnchorId("WHEAT")).toBe("farming-wheat");
    expect(farmBlockWikiAnchorId("BEE_HIVE")).toBe("farming-bee_hive");
  });

  test("wheat grows faster by water and in the rain, sown on tilled soil from its seeds", () => {
    const stats = buildFarmBlockWikiStats(WHEAT_FARM_BLOCK);
    expect(stat(stats, "Kind").value).toBe("Crop");
    expect(stat(stats, "Stages").value).toBe("Sprouts → Seedlings → Young wheat → Turning gold → Ripe");
    expect(stat(stats, "First to last stage").value).toBe(
      formatDuration(WHEAT_STAGE_GROWTH_SECONDS * (WHEAT_FARM_BLOCK.stage_names.length - 1)),
    );
    expect(stat(stats, "At the fastest").hint).toContain(
      `${1 + WHEAT_WATER_BONUS + WHEAT_RAIN_BONUS}×`,
    );
    const water = stat(stats, "Water nearby");
    expect(water.value).toBe(`+${WHEAT_WATER_BONUS * 100}%`);
    expect(water.hint).toContain(`within ${WHEAT_WATER_RADIUS} cells`);
    expect(water.hint).toContain(`at most ${WHEAT_WATER_MAX_DEPTH} below`);
    expect(water.hint).toContain("Ocean");
    expect(stat(stats, "Weather: Rain").value).toBe(`+${WHEAT_RAIN_BONUS * 100}%`);
    expect(stat(stats, "Sown on").value).toBe("Tilled Soil");
    expect(stat(stats, "Sown on").hint).toContain("Hoe");
    expect(stat(stats, "Sown from").value).toBe("Wheat Seeds");
    expect(stats.some((row) => row.label === "Placed from")).toBe(false);
    expect(stat(stats, "Yields").value).toBe("Wheat (1–2), Wheat Seeds (1–2, 75% chance)");
    expect(stat(stats, "Scaled by").value).toBe("Crop yield (Wheat), Seeds saved (Wheat Seeds)");
    expect(stat(stats, "Double harvest").value).toBe(
      `Up to ${MAX_DOUBLE_HARVEST_CHANCE * 100}% chance`,
    );
    expect(stat(stats, "Broken").value).toBe("Wheat Seeds");
    expect(stat(stats, "Broken").hint).toContain("leaves the Tilled Soil behind");
  });

  test("a bee hive fills faster among flowers, and is placed rather than sown", () => {
    const stats = buildFarmBlockWikiStats(BEE_HIVE_FARM_BLOCK);
    expect(stat(stats, "Kind").value).toBe("Producer");
    expect(stat(stats, "Each stage").value).toBe(formatDuration(BEE_HIVE_STAGE_GROWTH_SECONDS));
    const flowers = stat(stats, "Flowers nearby");
    expect(flowers.value).toBe("+15% each");
    expect(flowers.hint).toContain(`up to +${BEE_HIVE_MAX_FLOWER_BONUS * 100}%`);
    expect(flowers.hint).toContain("20 of them");
    expect(flowers.hint).toContain(`any of ${FLOWER_BLOCK_TYPES.length} kinds`);
    expect(stat(stats, "At the fastest").value).toBe("1 min 30s");
    expect(stat(stats, "Placed from").value).toBe("Bee Hive");
    expect(stats.some((row) => row.label === "Sown on")).toBe(false);
    expect(stat(stats, "Yields").value).toBe("Honey (1–2)");
    expect(stat(stats, "Harvest").hint).toContain("Full of honey");
    expect(stat(stats, "Harvest").hint).toContain("starts over at Empty");
    expect(stat(stats, "Broken").value).toBe("Bee Hive");
  });
});

describe("harvests on the wiki", () => {
  test("the yield modifiers mirror what the harvest reads", () => {
    for (const [yield_kind, modifier] of Object.entries(HARVEST_YIELD_MODIFIERS)) {
      const totals = createEmptySkillModifierTotals();
      totals[modifier] = 0.5;
      expect(harvestModifiersFromTotals(totals).yield_multipliers[yield_kind as HarvestYieldKind]).toBe(1.5);
    }
  });

  test("a double harvest doubles exactly the drops the wiki says it does", () => {
    for (const definition of listFarmBlockDefinitions()) {
      const once = rollFarmHarvest(definition, NEUTRAL_HARVEST_MODIFIERS, () => 0);
      const twice = rollFarmHarvest(
        definition,
        { ...NEUTRAL_HARVEST_MODIFIERS, double_harvest_chance: 1 },
        () => 0,
      );
      const doubled = twice.drops
        .filter((drop, index) => drop.quantity === 2 * (once.drops[index]?.quantity ?? 0))
        .map((drop) => drop.item_type_id);
      expect(doubled).toEqual(listDoubledHarvestDrops(definition).map((drop) => drop.item_type_id));
    }
  });

  test("the skills tuning a harvest, and the tree harvesting trains", () => {
    expect(listHarvestTrainingTrees().map((tree) => tree.tree_id)).toEqual(["botany"]);
    expect(listFarmHarvestSkills(WHEAT_FARM_BLOCK).map((skill) => skill.skill_id)).toEqual([
      "green_thumb",
      "seed_saver",
      "bountiful_harvest",
      "harvest_moon",
    ]);
    expect(listFarmHarvestSkills(BEE_HIVE_FARM_BLOCK).map((skill) => skill.skill_id)).toEqual([
      "beekeeper",
      "apiarist",
      "bountiful_harvest",
      "harvest_moon",
    ]);
    expect(describeFarmHarvestDrops(BEE_HIVE_FARM_BLOCK)).toBe("Honey (1–2)");
    expect(
      listFarmHarvestsDroppingItem("wheat_seeds").map(({ definition }) => definition.block_type),
    ).toEqual(["WHEAT"]);
  });
});

describe("getting started", () => {
  test("tilling quotes the tilling rules, and tilled soil drops nothing", () => {
    const ground = describeTillableGround();
    for (const terrain_type of TILLABLE_TERRAIN_TYPES) {
      expect(ground).toContain(formatTerrainTypeName(terrain_type));
    }
    for (const block_type of TILLABLE_BLOCK_TYPES) {
      expect(ground).toContain(getBlockTypeDefinition(block_type).display_name);
    }
    expect(ground).toBe("Grass, Dirt, Dry grass or Autumn grass ground, or the top of a Dirt Block");
    const stats = buildTillingWikiStats();
    expect(stat(stats, "Tilled with").value).toBe("Hoe");
    expect(stat(stats, "Tills").value).toBe(ground);
    expect(stat(stats, "Makes").value).toBe("Tilled Soil");
    expect(stat(stats, "Makes").hint).toBe("Sow Wheat on it");
    expect(stat(stats, "Tilled Soil drops").value).toBe("Nothing");
    expect(String(stat(stats, "Brushes aside").hint)).toContain("Tall Grass");
  });

  test("the farming kit's sources come from the drop tables, mob loot and harvests", () => {
    expect(listFarmingStarterItems().map((item) => item.item_type_id)).toEqual([
      "hoe",
      "bee_hive",
      "wheat_seeds",
    ]);
    expect(describeFarmingItemSources(getItemTypeDefinition("hoe"))).toBe(
      `Slay Goblin (${Math.round(GOBLIN_HOE_DROP_CHANCE * 100)}% chance)`,
    );
    const seeds = describeFarmingItemSources(getItemTypeDefinition("wheat_seeds"));
    expect(seeds).toStartWith("Break Tall Grass (");
    expect(seeds).toContain("; Slay Goblin (1–3, 30% chance)");
    expect(seeds).toEndWith("; Harvest Wheat (1–2, 75% chance)");
    expect(describeFarmingItemSources(getItemTypeDefinition("bee_hive"))).toBe("Break Bee Hive");
  });

  test("wild hives hang in every tree kind with a hive chance, quoted per kind", () => {
    const kinds = TREE_KINDS.filter((kind) => (TREE_KIND_DEFINITIONS[kind].bee_hive_chance ?? 0) > 0);
    expect(listWildHiveTreeKinds().map(({ definition }) => definition.kind)).toEqual(kinds);
    const rows = buildWildHiveWikiStats();
    for (const kind of kinds) {
      const definition = TREE_KIND_DEFINITIONS[kind];
      const row = stat(rows, definition.display_name);
      expect(row.value).toBe(`${(definition.bee_hive_chance ?? 0) * 100}% of trees`);
      expect(row.hint).toStartWith("Grows in ");
    }
  });
});

describe("farming cross-links", () => {
  test("items link into the farming page", () => {
    expect(listFarmingLinksForItem(getItemTypeDefinition("hoe"))).toEqual([
      { href: "/docs/farming#farming-tilling", label: "Tilling" },
    ]);
    expect(listFarmingLinksForItem(getItemTypeDefinition("wheat_seeds")).map((link) => link.href)).toEqual([
      "/docs/farming#farming-wheat",
    ]);
    expect(listFarmingLinksForItem(getItemTypeDefinition("honey")).map((link) => link.href)).toEqual([
      "/docs/farming#farming-bee_hive",
    ]);
    expect(listFarmingLinksForItem(getItemTypeDefinition("stone_block"))).toEqual([]);
  });

  test("a farm block links out to its items, its boosts and its skills", () => {
    expect(listFarmBlockSourceLinks(WHEAT_FARM_BLOCK).map((link) => link.href)).toEqual([
      "/docs/items#item-wheat_seeds",
    ]);
    expect(listFarmGrowthBoostLinks(BEE_HIVE_FARM_BLOCK)).toHaveLength(FLOWER_BLOCK_TYPES.length);
    for (const link of listFarmGrowthBoostLinks(BEE_HIVE_FARM_BLOCK)) {
      expect(link.href).toStartWith("/docs/items#item-");
    }
    expect(listFarmGrowthBoostLinks(WHEAT_FARM_BLOCK)).toEqual([
      { href: "/docs/atmospheres#weather-rain", label: "Rain" },
    ]);
    const skills = listFarmHarvestSkillLinks(WHEAT_FARM_BLOCK);
    expect(skills[0]).toEqual({ href: "/docs/skills#skill-tree-botany", label: "Botany tree" });
    expect(skills.map((link) => link.href)).toContain("/docs/skills#skill-green_thumb");
  });
});
