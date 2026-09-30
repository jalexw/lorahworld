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

/** What an atmosphere's sky holds: a sun, stars, both, or no open sky at all. */
export function describeSkyBodies(atmosphere: IAtmosphereTypeDefinition): string {
  const hasSun: boolean = atmosphere.look.sun && atmosphere.daylight_cycle;
  if (hasSun && atmosphere.look.stars) {
    return "Sun by day, stars by night";
  }
  if (hasSun) {
    return "Sun by day";
  }
  if (atmosphere.look.stars) {
    return "Stars";
  }
  return "None";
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
      label: "Sun and stars",
      value: skyBodies,
      hint:
        skyBodies === "None"
          ? "No open sky overhead: no sun or stars ever show, whatever the clock or weather"
          : "Only while the weather is clear — cloud and rain hide them",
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
  stats.push({
    label: "Fog",
    value: atmosphere.look.fog
      ? `${formatDistance(atmosphere.look.fog.near)} to ${formatDistance(atmosphere.look.fog.far)}`
      : "None",
    hint: atmosphere.look.fog
      ? "The scene fades into the sky color between these distances from the camera (rain and cloud pull them in closer)"
      : "Unlimited visibility in clear weather",
  });
  return stats;
}

/**
 * The stats the wiki shows for a weather condition: how it changes the look
 * of whatever atmosphere it happens in, and what falls.
 */
export function buildWeatherConditionWikiStats(
  condition: IWeatherConditionDefinition,
): WikiStat[] {
  return [
    {
      label: "Precipitation",
      value: condition.precipitation === "rain" ? "Rain" : "None",
    },
    {
      label: "Overcast",
      value: `${Math.round(condition.overcast * 100)}%`,
      hint: "How far the sky is pulled toward flat overcast grey",
    },
    {
      label: "Light",
      value: `${Math.round(condition.light_multiplier * 100)}%`,
      hint: "Multiplier on the atmosphere's ambient and sun light",
    },
    {
      label: "Fog distance",
      value: `${Math.round(condition.fog_distance_multiplier * 100)}%`,
      hint: "Multiplier on the atmosphere's fog distances, where it has fog",
    },
    {
      label: "Sun and stars",
      value:
        condition.celestial_visibility >= 1
          ? "Visible"
          : condition.celestial_visibility <= 0
            ? "Hidden"
            : `${Math.round(condition.celestial_visibility * 100)}% visible`,
      hint: "How much of the sun and stars shows through, in atmospheres with an open sky",
    },
  ];
}
