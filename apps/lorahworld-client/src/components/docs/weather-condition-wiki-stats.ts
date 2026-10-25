// weather-condition-wiki-stats.ts
//
// The stats the wiki's atmospheres page shows for each weather condition,
// read out of its registry entry.

import type { IWeatherConditionDefinition } from "@lorahworld/common/Atmosphere";
import type { WikiStat } from "./wiki-stat-list";

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

/** What falls under a condition, in words. */
export function describePrecipitation(condition: IWeatherConditionDefinition): string {
  if (condition.precipitation === "none") {
    return "None";
  }
  if (condition.precipitation_intensity > 1) {
    return "Heavy rain";
  }
  return "Rain";
}

/** How often lightning strikes under a condition, in words. */
export function describeLightning(condition: IWeatherConditionDefinition): string {
  const rate: number = condition.lightning_per_minute;
  if (!(rate > 0)) {
    return "None";
  }
  return `About ${Math.round(rate)} strike${Math.round(rate) === 1 ? "" : "s"} a minute`;
}

/**
 * The stats the wiki shows for a weather condition: how it changes the look
 * of whatever atmosphere it happens in, what falls, how cloudy and windy it
 * is and whether lightning strikes.
 */
export function buildWeatherConditionWikiStats(
  condition: IWeatherConditionDefinition,
): WikiStat[] {
  return [
    {
      label: "Precipitation",
      value: describePrecipitation(condition),
      ...(condition.precipitation === "none"
        ? {}
        : { hint: "Falls as snow over snowfields, ice and high peaks" }),
    },
    {
      label: "Overcast",
      value: percent(condition.overcast),
      hint: "How far the sky is pulled toward flat overcast grey",
    },
    {
      label: "Clouds",
      value: percent(condition.cloud_cover),
      hint: "How much of an open sky is covered by drifting clouds (their shadows slide over the land)",
    },
    {
      label: "Wind",
      value: percent(condition.wind_strength),
      hint: "How hard the wind blows: it drifts the clouds, slants the rain and sways the grass and leaves",
    },
    {
      label: "Lightning",
      value: describeLightning(condition),
      ...(condition.lightning_per_minute > 0
        ? { hint: "Each flash lights the world, and its thunder rolls after it — later the farther it struck" }
        : {}),
    },
    {
      label: "Light",
      value: percent(condition.light_multiplier),
      hint: "Multiplier on the atmosphere's ambient and sun light",
    },
    {
      label: "Fog distance",
      value: percent(condition.fog_distance_multiplier),
      hint: "Multiplier on the atmosphere's fog distances, where it has fog",
    },
    {
      label: "Sun, moon and stars",
      value:
        condition.celestial_visibility >= 1
          ? "Visible"
          : condition.celestial_visibility <= 0
            ? "Hidden"
            : `${percent(condition.celestial_visibility)} visible`,
      hint: "How much of the sun, moon and stars shows through, in atmospheres with an open sky",
    },
  ];
}
