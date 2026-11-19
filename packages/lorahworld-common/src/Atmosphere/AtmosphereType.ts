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
//   - "overworld": open sky following the daylight cycle, with clear, cloudy,
//     foggy, rainy and stormy spells rolling through (`atmosphere-types/`).
//   - "fair": the overworld's sky, but only ever clear or partly cloudy, with
//     no morning mist — nothing closes the view in. For the tutorial vale.
//   - "cavern": a dark cave everywhere — no daylight whatever the clock says,
//     dense dark fog, dim light, no weather at all, and no open sky: no sun,
//     moon or stars. For dungeon worlds.

import type { z as zod } from "zod";
import { OVERWORLD_ATMOSPHERE } from "./atmosphere-types/overworld";
import { FAIR_ATMOSPHERE } from "./atmosphere-types/fair";
import { CAVERN_ATMOSPHERE } from "./atmosphere-types/cavern";
import {
  isValidWeatherCondition,
  WEATHER_CONDITIONS,
  type WeatherCondition,
} from "./WeatherCondition";

export const ATMOSPHERE_TYPE_IDS = [
  "overworld",
  "fair",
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
 * Fog measured against how far the client can see — the radius of the world
 * it streams (render distance × chunk size) — rather than in world units, so
 * the land fades into the horizon just before it runs out instead of ending
 * in a hard edge, at whatever render distance the player picked.
 */
export interface IAtmosphereViewFog {
  /** Where the fog begins, as a fraction of the view distance. */
  near_fraction: number;
  /** Where it is total, as a fraction of the view distance (at most 1). */
  far_fraction: number;
}

/**
 * How an atmosphere looks in full daylight and at full night; the client
 * blends between the two by the world's daylight factor (see `WorldTime.ts`)
 * — or sits at the night look forever when the type has no daylight cycle.
 */
export interface IAtmosphereLook {
  /**
   * The sky's color at the horizon — what the fog fades the land into and
   * the scene background behind everything.
   */
  sky_day: HexColor;
  sky_night: HexColor;
  /** The sky's color overhead; the sky dome blends up to it from the horizon. */
  zenith_day: HexColor;
  zenith_night: HexColor;
  /**
   * The warm glow low in the sky around the sun as it rises and sets (and a
   * little of it over the whole horizon), at its strongest with the sun on
   * the horizon. Cloud dulls it.
   */
  dusk_glow: HexColor;
  /** Ambient light intensity. */
  ambient_day: number;
  ambient_night: number;
  /** Directional (sun) light intensity. */
  directional_day: number;
  directional_night: number;
  /** Distance fog in world units, or null for none. */
  fog: IAtmosphereFog | null;
  /**
   * Distance fog measured against the view distance, or null for none. Where
   * an atmosphere has both, the nearer of the two wins.
   */
  view_fog: IAtmosphereViewFog | null;
  /**
   * How far a morning mist pulls the fog in at its thickest, around sunrise,
   * in [0, 1] (0 for none): the fog distances shrink by this share at dawn
   * and the mist burns off through the morning. Only matters with fog.
   */
  dawn_mist: number;
  /**
   * Whether a sun crosses the sky with the world's clock (only where the
   * atmosphere has a daylight cycle) and whether stars come out at night.
   * Both show only through weather clear enough to see them (a condition's
   * `celestial_visibility`). False for anywhere without an open sky above it
   * — underground, a dungeon — so no sun or stars ever show there.
   */
  sun: boolean;
  stars: boolean;
  /**
   * Whether a moon crosses the night sky, waxing and waning over the days
   * (see `moon.ts`). Like the stars, it shows only through clear enough
   * weather.
   */
  moon: boolean;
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
  overworld: OVERWORLD_ATMOSPHERE,
  fair: FAIR_ATMOSPHERE,
  cavern: CAVERN_ATMOSPHERE,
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
 * Whether a world with this atmosphere lies under an open sky (a sun crosses
 * it) — the overworld and its fair-weather twin, not a cavern — so the
 * outdoor life (butterflies, fireflies, falling leaves) can be about in it.
 */
export function isOpenSkyAtmosphere(id: AtmosphereTypeId): boolean {
  return getAtmosphereTypeDefinition(id).look.sun;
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
