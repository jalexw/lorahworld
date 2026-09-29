// farm-growth-wiki-stats.ts
//
// What the wiki says about how a farm block grows, straight from the
// farming registry (`@lorahworld/common/Farming`): its stages, how long they
// take at the base pace and at the fastest, and each boost that speeds it
// up, described from the boost's own data.

import {
  WATER_TERRAIN_TYPES,
  estimateFarmGrowthSeconds,
  getFarmBlockLastStage,
  getFarmBlockStageName,
  getMaxFarmGrowthMultiplier,
  type IFarmBlockDefinition,
  type TFarmGrowthBoost,
} from "@lorahworld/common/Farming";
import { getWeatherConditionDefinition } from "@lorahworld/common/Atmosphere";
import type { WikiStat } from "./wiki-stat-list";
import {
  formatDuration,
  formatList,
  formatNumber,
  formatPercent,
  formatTerrainTypeName,
} from "./stat-formatting";

/** "Sprouts → Seedlings → … → Ripe": a farm block's stages, first to last. */
export function describeFarmBlockStages(definition: IFarmBlockDefinition): string {
  return definition.stage_names.join(" → ");
}

/** Seconds from the first stage to the last at the base pace. */
export function getFarmBlockBaseGrowthSeconds(definition: IFarmBlockDefinition): number {
  return estimateFarmGrowthSeconds(definition, 0, 1);
}

/** Seconds from the first stage to the last with every boost at its most. */
export function getFarmBlockFastestGrowthSeconds(definition: IFarmBlockDefinition): number {
  return estimateFarmGrowthSeconds(definition, 0, getMaxFarmGrowthMultiplier(definition));
}

/** A farm block's stages and how long they take. */
export function buildFarmGrowthWikiStats(definition: IFarmBlockDefinition): WikiStat[] {
  const first: string = getFarmBlockStageName(definition, 0);
  const last: string = getFarmBlockStageName(definition, getFarmBlockLastStage(definition));
  const fastest: number = getMaxFarmGrowthMultiplier(definition);
  return [
    {
      label: "Stages",
      value: describeFarmBlockStages(definition),
      hint: `${definition.stage_names.length} stages, one after another; only the last can be harvested`,
    },
    {
      label: "Each stage",
      value: formatDuration(definition.stage_growth_seconds),
      hint: "At the base pace, with nothing speeding it up",
    },
    {
      label: "First to last stage",
      value: formatDuration(getFarmBlockBaseGrowthSeconds(definition)),
      hint: `${first} to ${last} at the base pace`,
    },
    ...(fastest > 1
      ? [
          {
            label: "At the fastest",
            value: formatDuration(getFarmBlockFastestGrowthSeconds(definition)),
            hint: `${first} to ${last} with every boost below at its most: ${formatNumber(fastest)}× the base pace`,
          },
        ]
      : []),
  ];
}

/** One boost's row: what it looks for and how much it adds. */
export function describeFarmGrowthBoost(boost: TFarmGrowthBoost): WikiStat {
  switch (boost.kind) {
    case "nearby_blocks": {
      const needed: number = Math.ceil(boost.max_bonus / boost.bonus_per_block);
      return {
        label: `${boost.label} nearby`,
        value: `+${formatPercent(boost.bonus_per_block)} each`,
        hint: `Each one within ${boost.radius} cells to either side and ${boost.vertical_radius} up or down (any of ${boost.block_types.length} kinds), up to +${formatPercent(boost.max_bonus)} in all — ${needed} of them`,
      };
    }
    case "nearby_water":
      return {
        label: "Water nearby",
        value: `+${formatPercent(boost.bonus)}`,
        hint: `Open water (${formatList(WATER_TERRAIN_TYPES.map(formatTerrainTypeName), "or")}) within ${boost.radius} cells to either side, level with it or at most ${boost.max_depth} below — never above`,
      };
    case "weather": {
      const weather: string = getWeatherConditionDefinition(boost.weather).display_name;
      return {
        label: `Weather: ${weather}`,
        value: `+${formatPercent(boost.bonus)}`,
        hint: `While the world's weather is ${weather.toLowerCase()}, wherever it stands`,
      };
    }
  }
}

/** Every boost of a farm block, in the registry's order. */
export function buildFarmGrowthBoostWikiStats(definition: IFarmBlockDefinition): WikiStat[] {
  return definition.boosts.map(describeFarmGrowthBoost);
}
