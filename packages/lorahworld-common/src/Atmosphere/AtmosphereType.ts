// AtmosphereType.ts
//
// The registry of atmosphere types a world can have. A world's atmosphere is
// fixed per world (a `worlds` row column, see `WorldDefinition.ts`) and is
// data, not code: an entry here describes how the world's sky, fog and light
// look, whether they follow the world's day/night cycle, and which weather
// conditions the world can be in and how they roll from one to the next.
// Adding an atmosphere type is adding an entry — the client renders it, the
// weather simulation schedules it, the admin worlds page and the wiki list
// it, and the server validates it, all from this table.
//
//   - "overworld": open sky following the daylight cycle, with clear, cloudy
//     and rainy spells rolling through.
//   - "cavern": a dark cave everywhere — no daylight whatever the clock says,
//     dense dark fog, dim light, no weather at all, and no open sky: no sun
//     and no stars. For dungeon worlds.

import type { z as zod } from "zod";
import {
  isValidWeatherCondition,
  WEATHER_CONDITIONS,
  type WeatherCondition,
} from "./WeatherCondition";

export const ATMOSPHERE_TYPE_IDS = [
  "overworld",
  "cavern",
] as const satisfies readonly string[];

export type AtmosphereTypeId = (typeof ATMOSPHERE_TYPE_IDS)[number];

export const DEFAULT_ATMOSPHERE_TYPE_ID =
  "overworld" as const satisfies AtmosphereTypeId;

export function isValidAtmosphereTypeId(val: string): val is AtmosphereTypeId {
  return (
    ATMOSPHERE_TYPE_IDS satisfies readonly string[] as readonly string[]
  ).includes(val);
}

export function createAtmosphereTypeIdSchema(z: typeof zod) {
  return z.enum(ATMOSPHERE_TYPE_IDS);
}

/** A CSS-style hex color ("#rrggbb"). */
export type HexColor = `#${string}`;

/**
 * Distance fog: the scene fades to the sky color between `near` and `far`
 * world units from the camera.
 */
export interface IAtmosphereFog {
  near: number;
  far: number;
}

/**
 * How an atmosphere looks in full daylight and at full night; the client
 * blends between the two by the world's daylight factor (see `WorldTime.ts`)
 * — or sits at the night look forever when the type has no daylight cycle.
 */
export interface IAtmosphereLook {
  /** Sky (scene background and fog) color. */
  sky_day: HexColor;
  sky_night: HexColor;
  /** Ambient light intensity. */
  ambient_day: number;
  ambient_night: number;
  /** Directional (sun) light intensity. */
  directional_day: number;
  directional_night: number;
  /** Distance fog, or null for none. */
  fog: IAtmosphereFog | null;
  /**
   * Whether a sun crosses the sky with the world's clock (only where the
   * atmosphere has a daylight cycle) and whether stars come out at night.
   * Both show only through weather clear enough to see them (a condition's
   * `celestial_visibility`). False for anywhere without an open sky above it
   * — underground, a dungeon — so no sun or stars ever show there.
   */
  sun: boolean;
  stars: boolean;
}

/**
 * How weather rolls through an atmosphere. A "spell" is one stretch of a
 * condition; when it ends the next condition is drawn from the weights for
 * the current one. An atmosphere whose conditions never transition (every
 * weight table empty) has fixed weather: the world stays at `initial`.
 */
export interface IAtmosphereWeatherPattern {
  /** The condition a world with this atmosphere starts in. */
  initial: WeatherCondition;
  /** Shortest and longest a single spell of weather lasts, in seconds. */
  min_spell_seconds: number;
  max_spell_seconds: number;
  /**
   * For each condition, the relative weights of the conditions that may
   * follow it. Conditions absent from every table (and never the initial
   * one) can never occur in this atmosphere.
   */
  transitions: Readonly<
    Partial<Record<WeatherCondition, Readonly<Partial<Record<WeatherCondition, number>>>>>
  >;
}

export interface IAtmosphereTypeDefinition {
  id: AtmosphereTypeId;
  display_name: string;
  description: string;
  /**
   * Whether the sky and light follow the world's clock. When false the
   * atmosphere is rendered at its night look around the clock, whatever
   * time the world reads.
   */
  daylight_cycle: boolean;
  look: IAtmosphereLook;
  weather: IAtmosphereWeatherPattern;
}

export const ATMOSPHERE_TYPE_DEFINITIONS: Readonly<
  Record<AtmosphereTypeId, IAtmosphereTypeDefinition>
> = Object.freeze({
  overworld: {
    id: "overworld",
    display_name: "Overworld",
    description:
      "Open sky that follows the world's day/night cycle, with clear, cloudy and rainy weather rolling through.",
    daylight_cycle: true,
    look: {
      sky_day: "#87ceeb",
      sky_night: "#04060f",
      ambient_day: 0.8,
      ambient_night: 0.15,
      directional_day: 1,
      directional_night: 0.08,
      fog: null,
      sun: true,
      stars: true,
    },
    weather: {
      initial: "clear",
      min_spell_seconds: 120,
      max_spell_seconds: 360,
      transitions: {
        // Clear skies mostly stay clear; when they turn it is to cloud first
        clear: { clear: 3, cloudy: 2 },
        // Cloud either breaks up or opens into rain
        cloudy: { clear: 2, cloudy: 1, rain: 2 },
        // Rain eases back to cloud (never straight to clear)
        rain: { cloudy: 3, rain: 1 },
      },
    },
  },
  cavern: {
    id: "cavern",
    display_name: "Cavern",
    description:
      "A dark cave everywhere: no daylight whatever the world's clock reads, dense dark fog, dim light, and no weather. For dungeon worlds.",
    daylight_cycle: false,
    look: {
      // Never used while daylight_cycle is false, but kept sensible so a
      // future cave with skylights has a day look to blend toward
      sky_day: "#1a1612",
      sky_night: "#050403",
      ambient_day: 0.35,
      ambient_night: 0.22,
      directional_day: 0.3,
      directional_night: 0.12,
      fog: { near: 4, far: 28 },
      // Underground: rock overhead, so no sun and no stars — even though a
      // cavern sits at its night look around the clock
      sun: false,
      stars: false,
    },
    weather: {
      initial: "clear",
      min_spell_seconds: 120,
      max_spell_seconds: 360,
      // No transitions: a cavern's weather is fixed
      transitions: {},
    },
  },
});

export function getAtmosphereTypeDefinition(
  id: AtmosphereTypeId,
): IAtmosphereTypeDefinition {
  const definition = ATMOSPHERE_TYPE_DEFINITIONS[id];
  if (!definition) {
    throw new Error(`Unknown atmosphere type: '${id}'`);
  }
  return definition;
}

export function listAtmosphereTypeDefinitions(): readonly IAtmosphereTypeDefinition[] {
  return ATMOSPHERE_TYPE_IDS.map(getAtmosphereTypeDefinition);
}

/**
 * Every weather condition a world with this atmosphere can ever be in: its
 * initial condition plus everything reachable through its transition tables
 * (in registry order).
 */
export function listPossibleWeatherConditions(
  atmosphere: IAtmosphereTypeDefinition,
): readonly WeatherCondition[] {
  const reachable = new Set<WeatherCondition>([atmosphere.weather.initial]);
  for (const [, weights] of Object.entries(atmosphere.weather.transitions)) {
    for (const [next, weight] of Object.entries(weights ?? {})) {
      if (isValidWeatherCondition(next) && typeof weight === "number" && weight > 0) {
        reachable.add(next);
      }
    }
  }
  return WEATHER_CONDITIONS.filter((condition) => reachable.has(condition));
}

/** Whether a world with this atmosphere can be in the given weather. */
export function atmosphereSupportsWeather(
  atmosphere: IAtmosphereTypeDefinition,
  condition: WeatherCondition,
): boolean {
  return listPossibleWeatherConditions(atmosphere).includes(condition);
}
