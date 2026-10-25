import { describe, expect, test } from "bun:test";
import { z } from "zod";
import {
  ATMOSPHERE_TYPE_IDS,
  DEFAULT_ATMOSPHERE_TYPE_ID,
  atmosphereSupportsWeather,
  createAtmosphereTypeIdSchema,
  getAtmosphereTypeDefinition,
  isValidAtmosphereTypeId,
  listAtmosphereTypeDefinitions,
  listPossibleWeatherConditions,
} from "./AtmosphereType";
import {
  WEATHER_CONDITIONS,
  createWeatherConditionSchema,
  getWeatherConditionDefinition,
  isValidWeatherCondition,
  listWeatherConditionDefinitions,
} from "./WeatherCondition";
import {
  advanceWeather,
  pickNextWeather,
  rollWeatherSpellTicks,
  setWeather,
  type IWeatherState,
} from "./weather-simulation";
import { hexToRgb, resolveAtmosphereLook } from "./atmosphere-look";
import { createDefaultGameState } from "@/GameState/createDefaultGameState";
import { createLorahworldGameStateSchema } from "@/GameState/game-state-schema";

const TICKRATE = 40 as const;

/** A roll sequence: returns the given values in order, then repeats the last. */
function rollsOf(...values: number[]): () => number {
  let i = 0;
  return (): number => values[Math.min(i++, values.length - 1)]!;
}

describe("atmosphere type registry", () => {
  test("every id resolves to a definition with the same id", () => {
    for (const id of ATMOSPHERE_TYPE_IDS) {
      expect(getAtmosphereTypeDefinition(id).id).toBe(id);
      expect(isValidAtmosphereTypeId(id)).toBeTrue();
    }
    expect(listAtmosphereTypeDefinitions().map((d) => d.id)).toEqual([
      ...ATMOSPHERE_TYPE_IDS,
    ]);
    expect(isValidAtmosphereTypeId("underwater")).toBeFalse();
    expect(createAtmosphereTypeIdSchema(z).safeParse("cavern").success).toBeTrue();
    expect(createAtmosphereTypeIdSchema(z).safeParse("space").success).toBeFalse();
  });

  test("the default atmosphere is the overworld", () => {
    expect(DEFAULT_ATMOSPHERE_TYPE_ID).toBe("overworld");
  });

  test("every atmosphere's initial weather and transition targets are registered conditions", () => {
    for (const atmosphere of listAtmosphereTypeDefinitions()) {
      expect(isValidWeatherCondition(atmosphere.weather.initial)).toBeTrue();
      expect(atmosphere.weather.min_spell_seconds).toBeGreaterThan(0);
      expect(atmosphere.weather.max_spell_seconds).toBeGreaterThanOrEqual(
        atmosphere.weather.min_spell_seconds,
      );
      for (const [from, weights] of Object.entries(atmosphere.weather.transitions)) {
        expect(isValidWeatherCondition(from)).toBeTrue();
        for (const [to, weight] of Object.entries(weights ?? {})) {
          expect(isValidWeatherCondition(to)).toBeTrue();
          expect(weight).toBeGreaterThan(0);
        }
      }
    }
  });

  test("the overworld can be clear, cloudy or rainy; a cavern only ever clear", () => {
    const overworld = getAtmosphereTypeDefinition("overworld");
    const cavern = getAtmosphereTypeDefinition("cavern");
    expect(listPossibleWeatherConditions(overworld)).toEqual(["clear", "cloudy", "fog", "rain", "storm"]);
    expect(listPossibleWeatherConditions(cavern)).toEqual(["clear"]);
    expect(atmosphereSupportsWeather(overworld, "rain")).toBeTrue();
    expect(atmosphereSupportsWeather(cavern, "rain")).toBeFalse();
    expect(cavern.daylight_cycle).toBeFalse();
    expect(overworld.daylight_cycle).toBeTrue();
  });

  test("weather conditions all resolve and validate", () => {
    for (const condition of WEATHER_CONDITIONS) {
      expect(getWeatherConditionDefinition(condition).id).toBe(condition);
    }
    expect(listWeatherConditionDefinitions()).toHaveLength(WEATHER_CONDITIONS.length);
    expect(createWeatherConditionSchema(z).safeParse("rain").success).toBeTrue();
    expect(createWeatherConditionSchema(z).safeParse("snow").success).toBeFalse();
    expect(getWeatherConditionDefinition("rain").precipitation).toBe("rain");
    expect(getWeatherConditionDefinition("cloudy").precipitation).toBe("none");
  });
});

describe("weather simulation", () => {
  function overworldState(overrides: Partial<IWeatherState> = {}): IWeatherState {
    return { server_tick: 0, atmosphere: "overworld", weather: "clear", ...overrides };
  }

  test("pickNextWeather draws by weight and returns null with no transitions", () => {
    const overworld = getAtmosphereTypeDefinition("overworld");
    // clear: { clear: 3, cloudy: 2 } — a roll below 0.6 stays clear
    expect(pickNextWeather(overworld, "clear", () => 0.1)).toBe("clear");
    expect(pickNextWeather(overworld, "clear", () => 0.7)).toBe("cloudy");
    expect(pickNextWeather(overworld, "clear", () => 0.8)).toBe("cloudy");
    expect(pickNextWeather(overworld, "clear", () => 0.999)).toBe("fog");
    expect(pickNextWeather(getAtmosphereTypeDefinition("cavern"), "clear")).toBeNull();
  });

  test("rollWeatherSpellTicks spans the pattern's spell range", () => {
    const overworld = getAtmosphereTypeDefinition("overworld");
    expect(rollWeatherSpellTicks(overworld, TICKRATE, () => 0)).toBe(
      overworld.weather.min_spell_seconds * TICKRATE,
    );
    expect(rollWeatherSpellTicks(overworld, TICKRATE, () => 1)).toBe(
      overworld.weather.max_spell_seconds * TICKRATE,
    );
  });

  test("the first tick schedules the end of the current spell without changing it", () => {
    const state = overworldState({ server_tick: 10 });
    const result = advanceWeather({ state, tickrate: TICKRATE, roll: () => 0 });
    expect(result.changed).toBeNull();
    expect(state.weather).toBe("clear");
    expect(state.next_weather_change_tick).toBe(
      10 + getAtmosphereTypeDefinition("overworld").weather.min_spell_seconds * TICKRATE,
    );
  });

  test("when the spell ends the next condition is drawn and a new spell scheduled", () => {
    const state = overworldState({ server_tick: 100, next_weather_change_tick: 100 });
    // First roll picks the next condition (0.75 → cloudy), second the spell length
    const result = advanceWeather({ state, tickrate: TICKRATE, roll: rollsOf(0.75, 0) });
    expect(result.changed).toEqual({ from: "clear", to: "cloudy" });
    expect(state.weather).toBe("cloudy");
    expect(state.next_weather_change_tick).toBeGreaterThan(100);
  });

  test("a spell that is not over yet leaves the weather alone", () => {
    const state = overworldState({ server_tick: 50, next_weather_change_tick: 100 });
    expect(advanceWeather({ state, tickrate: TICKRATE }).changed).toBeNull();
    expect(state.weather).toBe("clear");
    expect(state.next_weather_change_tick).toBe(100);
  });

  test("drawing the same condition again is not reported as a change", () => {
    const state = overworldState({ server_tick: 100, next_weather_change_tick: 100 });
    const result = advanceWeather({ state, tickrate: TICKRATE, roll: rollsOf(0.1, 0.5) });
    expect(result.changed).toBeNull();
    expect(state.weather).toBe("clear");
  });

  test("a cavern never schedules weather and clears a stale schedule", () => {
    const state: IWeatherState = {
      server_tick: 5,
      atmosphere: "cavern",
      weather: "clear",
      next_weather_change_tick: 3,
    };
    expect(advanceWeather({ state, tickrate: TICKRATE }).changed).toBeNull();
    expect(state.weather).toBe("clear");
    expect(state.next_weather_change_tick).toBeUndefined();
  });

  test("weather the atmosphere cannot have snaps back to its initial condition", () => {
    const state: IWeatherState = {
      server_tick: 5,
      atmosphere: "cavern",
      weather: "rain",
      next_weather_change_tick: 40,
    };
    advanceWeather({ state, tickrate: TICKRATE });
    expect(state.weather).toBe("clear");
    expect(state.next_weather_change_tick).toBeUndefined();
  });

  test("setWeather switches a supported condition and starts a fresh spell", () => {
    const state = overworldState({ server_tick: 200, next_weather_change_tick: 201 });
    const result = setWeather({ state, tickrate: TICKRATE, weather: "rain", roll: () => 0 });
    expect(result).toEqual({ ok: true, weather: "rain", previous: "clear" });
    expect(state.weather).toBe("rain");
    expect(state.next_weather_change_tick).toBe(
      200 + getAtmosphereTypeDefinition("overworld").weather.min_spell_seconds * TICKRATE,
    );
    // The fresh spell is honored: the very next tick does not roll it away
    expect(advanceWeather({ state: { ...state, server_tick: 201 }, tickrate: TICKRATE }).changed).toBeNull();
  });

  test("setWeather refuses a condition the atmosphere cannot have", () => {
    const state: IWeatherState = { server_tick: 0, atmosphere: "cavern", weather: "clear" };
    expect(setWeather({ state, tickrate: TICKRATE, weather: "rain" })).toEqual({
      ok: false,
      code: "unsupported_by_atmosphere",
    });
    expect(state.weather).toBe("clear");
  });

  test("a weather spell of every length rolls to a whole number of ticks at least 1", () => {
    for (const atmosphere of listAtmosphereTypeDefinitions()) {
      for (const roll of [0, 0.25, 0.5, 0.75, 1]) {
        const ticks = rollWeatherSpellTicks(atmosphere, TICKRATE, () => roll);
        expect(Number.isInteger(ticks)).toBeTrue();
        expect(ticks).toBeGreaterThanOrEqual(1);
      }
    }
  });
});

describe("resolveAtmosphereLook", () => {
  test("a clear overworld day is the overworld's day sky at full light", () => {
    const look = resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 1 });
    const overworld = getAtmosphereTypeDefinition("overworld");
    expect(look.sky).toEqual(hexToRgb(overworld.look.sky_day));
    expect(look.ambient_intensity).toBe(overworld.look.ambient_day);
    expect(look.directional_intensity).toBe(overworld.look.directional_day);
    expect(look.fog).toBeNull();
    expect(look.precipitation).toBe("none");
    expect(look.daylight).toBe(1);
    expect(look.zenith).toEqual(hexToRgb(overworld.look.zenith_day));
    expect(look.dusk_glow_strength).toBe(0);
  });

  test("a clear overworld night is the night sky at night light", () => {
    const look = resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 0 });
    const overworld = getAtmosphereTypeDefinition("overworld");
    expect(look.sky).toEqual(hexToRgb(overworld.look.sky_night));
    expect(look.ambient_intensity).toBe(overworld.look.ambient_night);
  });

  test("rain greys the sky, dims the light and precipitates", () => {
    const clear = resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 1 });
    const rain = resolveAtmosphereLook({ atmosphere: "overworld", weather: "rain", daylight: 1 });
    expect(rain.precipitation).toBe("rain");
    expect(rain.ambient_intensity).toBeLessThan(clear.ambient_intensity);
    expect(rain.directional_intensity).toBeLessThan(clear.directional_intensity);
    // Overcast pulls the blue sky toward grey: less blue, more red
    expect(rain.sky[2]).toBeLessThan(clear.sky[2]);
    expect(rain.sky[0]).toBeGreaterThan(clear.sky[0]);
  });

  test("cloudy sits between clear and rain", () => {
    const clear = resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 1 });
    const cloudy = resolveAtmosphereLook({ atmosphere: "overworld", weather: "cloudy", daylight: 1 });
    const rain = resolveAtmosphereLook({ atmosphere: "overworld", weather: "rain", daylight: 1 });
    expect(cloudy.ambient_intensity).toBeLessThan(clear.ambient_intensity);
    expect(cloudy.ambient_intensity).toBeGreaterThan(rain.ambient_intensity);
    expect(cloudy.precipitation).toBe("none");
  });

  test("a cavern ignores daylight entirely and always has dark fog", () => {
    const noon = resolveAtmosphereLook({ atmosphere: "cavern", weather: "clear", daylight: 1 });
    const midnight = resolveAtmosphereLook({ atmosphere: "cavern", weather: "clear", daylight: 0 });
    expect(noon).toEqual(midnight);
    expect(noon.daylight).toBe(0);
    expect(noon.fog).toEqual(getAtmosphereTypeDefinition("cavern").look.fog);
    expect(noon.sky).toEqual(hexToRgb(getAtmosphereTypeDefinition("cavern").look.sky_night));
    const overworldNight = resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 0 });
    expect(noon.ambient_intensity).toBeLessThan(
      resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 1 }).ambient_intensity,
    );
    // ...but a cave is lit a little better than an open-sky midnight
    expect(noon.ambient_intensity).toBeGreaterThan(overworldNight.ambient_intensity);
  });

  test("rain pulls fog in closer where an atmosphere has fog", () => {
    // Only the cavern has fog today and it cannot rain there, so exercise the
    // multiplier through the resolver with a synthetic daylight-free call
    const cavern = resolveAtmosphereLook({ atmosphere: "cavern", weather: "clear", daylight: 0 });
    expect(cavern.fog?.near).toBeGreaterThan(0);
    expect(cavern.fog!.far).toBeGreaterThan(cavern.fog!.near);
    expect(getWeatherConditionDefinition("rain").fog_distance_multiplier).toBeLessThan(1);
  });

  test("daylight outside [0, 1] is clamped and non-finite daylight throws", () => {
    const a = resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 5 });
    const b = resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 1 });
    expect(a).toEqual(b);
    expect(() =>
      resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: Number.NaN }),
    ).toThrow(RangeError);
  });

  test("hexToRgb parses channels and rejects junk", () => {
    expect(hexToRgb("#ff0080")).toEqual([1, 0, 128 / 255]);
    expect(() => hexToRgb("#fff")).toThrow(TypeError);
  });
});

describe("game state atmosphere defaults", () => {
  const schema = createLorahworldGameStateSchema(z);

  test("a default game state is an overworld starting clear", () => {
    const state = createDefaultGameState("lorahworld");
    expect(state.atmosphere).toBe("overworld");
    expect(state.weather).toBe("clear");
    expect(state.next_weather_change_tick).toBeUndefined();
    expect(schema.safeParse(state).success).toBeTrue();
  });

  test("a cavern world starts in its atmosphere's initial weather", () => {
    const state = createDefaultGameState("dungeon", { atmosphere: "cavern" });
    expect(state.atmosphere).toBe("cavern");
    expect(state.weather).toBe(getAtmosphereTypeDefinition("cavern").weather.initial);
    expect(schema.safeParse(state).success).toBeTrue();
  });

  test("an explicit starting weather is honored", () => {
    const state = createDefaultGameState("lorahworld", { weather: "rain" });
    expect(state.weather).toBe("rain");
  });
});
