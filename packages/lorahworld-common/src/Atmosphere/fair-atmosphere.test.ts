import { describe, expect, test } from "bun:test";
import {
  atmosphereSupportsWeather,
  getAtmosphereTypeDefinition,
  isOpenSkyAtmosphere,
  listPossibleWeatherConditions,
} from "./AtmosphereType";
import { getWeatherConditionDefinition } from "./WeatherCondition";
import { advanceWeather, setWeather, type IWeatherState } from "./weather-simulation";
import { TUTORIAL_WORLD_ROW_SETTINGS } from "@/Tutorial/tutorial-world";

const TICKRATE = 40 as const;

/** A deterministic stand-in for Math.random (a small linear congruential generator). */
function seededRoll(seed: number): () => number {
  let s: number = seed >>> 0;
  return (): number => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x1_0000_0000;
  };
}

describe("the fair skies atmosphere", () => {
  const fair = getAtmosphereTypeDefinition("fair");
  const overworld = getAtmosphereTypeDefinition("overworld");

  test("is only ever clear or partly cloudy", () => {
    expect(listPossibleWeatherConditions(fair)).toEqual(["clear", "partly_cloudy"]);
    for (const weather of ["cloudy", "fog", "rain", "storm"] as const) {
      expect(atmosphereSupportsWeather(fair, weather)).toBeFalse();
    }
    expect(fair.weather.initial).toBe("clear");
  });

  test("has the overworld's sky and clock, without the morning mist", () => {
    expect(fair.daylight_cycle).toBeTrue();
    expect({ ...fair.look, dawn_mist: overworld.look.dawn_mist }).toEqual(overworld.look);
    expect(fair.look.dawn_mist).toBe(0);
  });

  test("never rolls into anything but its fair weather, however long it runs", () => {
    const state: IWeatherState = { server_tick: 0, atmosphere: "fair", weather: "clear" };
    const roll = seededRoll(7);
    const seen = new Set<string>([state.weather]);
    for (let spell = 0; spell < 500; spell++) {
      advanceWeather({ state, tickrate: TICKRATE, roll });
      state.server_tick = state.next_weather_change_tick ?? state.server_tick + 1;
      seen.add(state.weather);
    }
    expect([...seen].sort()).toEqual(["clear", "partly_cloudy"]);
  });

  test("refuses an admin's fog or rain, and snaps stale foul weather back to clear", () => {
    const state: IWeatherState = { server_tick: 0, atmosphere: "fair", weather: "clear" };
    expect(setWeather({ state, tickrate: TICKRATE, weather: "fog" })).toEqual({
      ok: false,
      code: "unsupported_by_atmosphere",
    });
    expect(setWeather({ state, tickrate: TICKRATE, weather: "partly_cloudy" }).ok).toBeTrue();

    const stale: IWeatherState = { server_tick: 0, atmosphere: "fair", weather: "rain" };
    advanceWeather({ state: stale, tickrate: TICKRATE, roll: () => 0 });
    expect(stale.weather).toBe("clear");
  });

  test("lies under an open sky, as the overworld does and a cavern does not", () => {
    expect(isOpenSkyAtmosphere("fair")).toBeTrue();
    expect(isOpenSkyAtmosphere("overworld")).toBeTrue();
    expect(isOpenSkyAtmosphere("cavern")).toBeFalse();
  });
});

describe("partly cloudy weather", () => {
  test("drifts clouds over without closing the view in or letting anything fall", () => {
    const clear = getWeatherConditionDefinition("clear");
    const partly = getWeatherConditionDefinition("partly_cloudy");
    const cloudy = getWeatherConditionDefinition("cloudy");
    expect(partly.precipitation).toBe("none");
    expect(partly.lightning_per_minute).toBe(0);
    expect(partly.fog_distance_multiplier).toBe(1);
    expect(partly.cloud_cover).toBeGreaterThan(clear.cloud_cover);
    expect(partly.cloud_cover).toBeLessThan(cloudy.cloud_cover);
    expect(partly.overcast).toBeLessThan(cloudy.overcast);
    expect(partly.light_multiplier).toBeGreaterThan(cloudy.light_multiplier);
    expect(partly.celestial_visibility).toBeGreaterThan(0);
  });

  test("never comes to the overworld, whose weather is unchanged", () => {
    const overworld = getAtmosphereTypeDefinition("overworld");
    expect(atmosphereSupportsWeather(overworld, "partly_cloudy")).toBeFalse();
  });
});

describe("the tutorial world's weather", () => {
  test("never fogs over or rains", () => {
    const atmosphere = getAtmosphereTypeDefinition(TUTORIAL_WORLD_ROW_SETTINGS.atmosphere);
    for (const weather of listPossibleWeatherConditions(atmosphere)) {
      const condition = getWeatherConditionDefinition(weather);
      expect(condition.precipitation).toBe("none");
      expect(condition.fog_distance_multiplier).toBe(1);
    }
    expect(atmosphere.look.dawn_mist).toBe(0);
  });
});
