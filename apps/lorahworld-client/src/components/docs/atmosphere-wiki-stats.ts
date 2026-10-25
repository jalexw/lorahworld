import {
  DEFAULT_ATMOSPHERE_TYPE_ID,
  getWeatherConditionDefinition,
  listPossibleWeatherConditions,
  type AtmosphereTypeId,
  type IAtmosphereTypeDefinition,
  type IWeatherConditionDefinition,
  type WeatherCondition,
} from "@lorahworld/common/Atmosphere";
import { formatDistance, formatSeconds } from "./stat-formatting";
import type { WikiStat } from "./wiki-stat-list";

/** Whether new worlds are created with this atmosphere. */
export function isDefaultAtmosphere(
  atmosphere: IAtmosphereTypeDefinition,
): boolean {
  return atmosphere.id === DEFAULT_ATMOSPHERE_TYPE_ID;
}

/** Anchor id for an atmosphere's entry, so other pages can link straight to it. */
export function atmosphereWikiAnchorId(id: AtmosphereTypeId): string {
  return `atmosphere-${id}`;
}

/** Anchor id for a weather condition's entry. */
export function weatherConditionWikiAnchorId(id: WeatherCondition): string {
  return `weather-${id}`;
}

/** The weather a world with this atmosphere can be in, as display names. */
export function describePossibleWeather(
  atmosphere: IAtmosphereTypeDefinition,
): string {
  return listPossibleWeatherConditions(atmosphere)
    .map((condition) => getWeatherConditionDefinition(condition).display_name)
    .join(", ");
}

/** What an atmosphere's sky holds: a sun, a moon, stars, or no open sky at all. */
export function describeSkyBodies(atmosphere: IAtmosphereTypeDefinition): string {
  const hasSun: boolean = atmosphere.look.sun && atmosphere.daylight_cycle;
  const night: string[] = [
    ...(atmosphere.look.moon ? ["moon"] : []),
    ...(atmosphere.look.stars ? ["stars"] : []),
  ];
  const nightBodies: string = night.join(" and ");
  if (hasSun && nightBodies) {
    return `Sun by day, ${nightBodies} by night`;
  }
  if (hasSun) {
    return "Sun by day";
  }
  if (nightBodies) {
    return nightBodies.charAt(0).toUpperCase() + nightBodies.slice(1);
  }
  return "None";
}

/** An atmosphere's fog, in words: fixed distances, a share of the view, or none. */
export function describeAtmosphereFog(atmosphere: IAtmosphereTypeDefinition): string {
  const { fog, view_fog } = atmosphere.look;
  const parts: string[] = [];
  if (fog) {
    parts.push(`${formatDistance(fog.near)} to ${formatDistance(fog.far)}`);
  }
  if (view_fog) {
    parts.push(
      `${Math.round(view_fog.near_fraction * 100)}% to ${Math.round(view_fog.far_fraction * 100)}% of the view distance`,
    );
  }
  return parts.length > 0 ? parts.join(", or ") : "None";
}

/**
 * The stats the wiki shows for an atmosphere type: whether its sky follows
 * the world's clock, what shines in it, the weather it can have and how long
 * each spell lasts, and its fog — all read out of the registry entry.
 */
export function buildAtmosphereWikiStats(
  atmosphere: IAtmosphereTypeDefinition,
): WikiStat[] {
  const possible: readonly WeatherCondition[] =
    listPossibleWeatherConditions(atmosphere);
  const hasWeather: boolean = possible.length > 1;
  const skyBodies: string = describeSkyBodies(atmosphere);
  const stats: WikiStat[] = [
    {
      label: "Daylight cycle",
      value: atmosphere.daylight_cycle ? "Follows the world clock" : "None",
      hint: atmosphere.daylight_cycle
        ? "The sky and lights blend from day to night with the world's time of day"
        : "Always its night look, whatever time the world's clock reads",
    },
    {
      label: "Sun, moon and stars",
      value: skyBodies,
      hint:
        skyBodies === "None"
          ? "No open sky overhead: no sun, moon or stars ever show, whatever the clock or weather"
          : "Only while the weather is clear enough — cloud and rain hide them, fog dims them. The moon waxes and wanes over the days, and now and then a full moon rises red",
    },
    {
      label: "Weather",
      value: describePossibleWeather(atmosphere),
      hint: hasWeather
        ? `Starts ${getWeatherConditionDefinition(atmosphere.weather.initial).display_name.toLowerCase()}; each spell rolls into the next on the server, and admins can switch it with /weather`
        : "Fixed: this atmosphere never changes weather",
    },
  ];
  if (hasWeather) {
    stats.push({
      label: "Weather spell length",
      value: `${formatSeconds(atmosphere.weather.min_spell_seconds)} to ${formatSeconds(atmosphere.weather.max_spell_seconds)}`,
      hint: "How long one stretch of weather lasts before the next condition is drawn",
    });
  }
  const fog: string = describeAtmosphereFog(atmosphere);
  stats.push({
    label: "Fog",
    value: fog,
    hint:
      fog === "None"
        ? "Unlimited visibility in clear weather"
        : "The scene fades into the horizon's color between these distances from the camera — the view distance is how far your render distance streams the world, so the land never ends in a hard edge (fog, rain and cloud pull it in closer, and so does the air over some ground)",
  });
  if (atmosphere.look.dawn_mist > 0) {
    stats.push({
      label: "Dawn mist",
      value: `${Math.round(atmosphere.look.dawn_mist * 100)}% closer at sunrise`,
      hint: "A morning mist gathers before dawn, thickest at sunrise, and burns off through the morning",
    });
  }
  return stats;
}

export { buildWeatherConditionWikiStats } from "./weather-condition-wiki-stats";
