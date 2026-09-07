// weather-simulation.ts
//
// The per-tick weather step. Weather is server-authoritative state on the
// world: `weather` is the current condition and `next_weather_change_tick`
// the server tick the current spell ends on. Each tick this rolls the spell
// forward according to the world's atmosphere type — drawing the next
// condition from the type's transition weights when the spell ends — and an
// admin can cut a spell short with `setWeather`. Pure: the caller hands in
// the state slice, the tickrate and (for tests) the random roll.

import { secondsToTicks } from "@/Combat/combat-constants";
import {
  atmosphereSupportsWeather,
  getAtmosphereTypeDefinition,
  type AtmosphereTypeId,
  type IAtmosphereTypeDefinition,
} from "./AtmosphereType";
import {
  isValidWeatherCondition,
  type WeatherCondition,
} from "./WeatherCondition";

/** The slice of a world's game state the weather simulation reads and writes. */
export interface IWeatherState {
  server_tick: number;
  atmosphere: AtmosphereTypeId;
  weather: WeatherCondition;
  /** Server tick the current spell of weather ends on; unset = unscheduled. */
  next_weather_change_tick?: number;
}

/** A random number in [0, 1), like `Math.random` (injectable for tests). */
export type TWeatherRoll = () => number;

export interface IAdvanceWeatherOpts {
  state: IWeatherState;
  tickrate: number;
  roll?: TWeatherRoll;
}

/**
 * Draw the condition following `current` from the atmosphere's transition
 * weights, or null when nothing can follow it (fixed weather).
 */
export function pickNextWeather(
  atmosphere: IAtmosphereTypeDefinition,
  current: WeatherCondition,
  roll: TWeatherRoll = Math.random,
): WeatherCondition | null {
  const weights = atmosphere.weather.transitions[current];
  if (!weights) {
    return null;
  }
  const candidates: { condition: WeatherCondition; weight: number }[] = [];
  for (const [condition, weight] of Object.entries(weights)) {
    if (
      isValidWeatherCondition(condition) &&
      typeof weight === "number" &&
      Number.isFinite(weight) &&
      weight > 0
    ) {
      candidates.push({ condition, weight });
    }
  }
  if (candidates.length === 0) {
    return null;
  }
  const totalWeight: number = candidates.reduce((sum, c) => sum + c.weight, 0);
  let remaining: number = roll() * totalWeight;
  for (const candidate of candidates) {
    remaining -= candidate.weight;
    if (remaining < 0) {
      return candidate.condition;
    }
  }
  // Floating point can leave a hair of weight unspent: the last candidate
  return candidates[candidates.length - 1]!.condition;
}

/** How many ticks the next spell of weather lasts, drawn from the pattern's range. */
export function rollWeatherSpellTicks(
  atmosphere: IAtmosphereTypeDefinition,
  tickrate: number,
  roll: TWeatherRoll = Math.random,
): number {
  const { min_spell_seconds, max_spell_seconds } = atmosphere.weather;
  const seconds: number =
    min_spell_seconds + roll() * Math.max(0, max_spell_seconds - min_spell_seconds);
  return secondsToTicks(seconds, tickrate);
}

export interface IAdvanceWeatherResult {
  /** Set when this tick ended a spell and began a new one. */
  changed: { from: WeatherCondition; to: WeatherCondition } | null;
}

/**
 * One tick of weather. Schedules the end of the current spell when none is
 * scheduled, and when the spell is up draws the next condition and schedules
 * that one. Atmospheres with fixed weather (no transitions from the current
 * condition) never schedule anything — and clear a stale schedule, so a
 * world whose atmosphere is later changed starts its spells fresh.
 */
export function advanceWeather(opts: IAdvanceWeatherOpts): IAdvanceWeatherResult {
  const { state, tickrate } = opts;
  const roll: TWeatherRoll = opts.roll ?? Math.random;
  const atmosphere = getAtmosphereTypeDefinition(state.atmosphere);

  // A world whose stored weather its atmosphere cannot have (e.g. the
  // atmosphere was changed under it) snaps back to that atmosphere's start
  if (!atmosphereSupportsWeather(atmosphere, state.weather)) {
    state.weather = atmosphere.weather.initial;
    delete state.next_weather_change_tick;
  }

  const weights = atmosphere.weather.transitions[state.weather];
  const canChange: boolean =
    !!weights && Object.values(weights).some((w) => typeof w === "number" && w > 0);
  if (!canChange) {
    delete state.next_weather_change_tick;
    return { changed: null };
  }

  const server_tick: number = state.server_tick;
  if (typeof state.next_weather_change_tick !== "number") {
    state.next_weather_change_tick =
      server_tick + rollWeatherSpellTicks(atmosphere, tickrate, roll);
    return { changed: null };
  }
  if (server_tick < state.next_weather_change_tick) {
    return { changed: null };
  }

  const from: WeatherCondition = state.weather;
  const to: WeatherCondition = pickNextWeather(atmosphere, from, roll) ?? from;
  state.weather = to;
  state.next_weather_change_tick =
    server_tick + rollWeatherSpellTicks(atmosphere, tickrate, roll);
  return { changed: from === to ? null : { from, to } };
}

/**
 * Why a `setWeather` command did nothing: the world's atmosphere can never
 * be in that condition.
 */
export type TSetWeatherFailureCode = "unsupported_by_atmosphere";

export type TSetWeatherResult =
  | { ok: true; weather: WeatherCondition; previous: WeatherCondition }
  | { ok: false; code: TSetWeatherFailureCode };

/**
 * An admin's `setWeather`: switch the world to a condition its atmosphere
 * allows and start a fresh spell of it (so the change is not undone a tick
 * later by a spell that was about to end).
 */
export function setWeather(
  opts: IAdvanceWeatherOpts & { weather: WeatherCondition },
): TSetWeatherResult {
  const { state, tickrate, weather } = opts;
  const roll: TWeatherRoll = opts.roll ?? Math.random;
  const atmosphere = getAtmosphereTypeDefinition(state.atmosphere);
  if (!atmosphereSupportsWeather(atmosphere, weather)) {
    return { ok: false, code: "unsupported_by_atmosphere" };
  }
  const previous: WeatherCondition = state.weather;
  state.weather = weather;
  state.next_weather_change_tick =
    state.server_tick + rollWeatherSpellTicks(atmosphere, tickrate, roll);
  return { ok: true, weather, previous };
}
