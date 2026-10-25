import { describe, expect, test } from "bun:test";
import {
  DUSK_GLOW_HORIZON_TINT,
  MOONLIGHT_AMBIENT,
  getDuskGlowFactor,
  resolveAtmosphereLook,
} from "./atmosphere-look";
import { getAtmosphereTypeDefinition } from "./AtmosphereType";
import { getWeatherConditionDefinition, listWeatherConditionDefinitions } from "./WeatherCondition";
import { hexToRgb } from "./sky-color";
import { SUNRISE_PHASE } from "@/WorldTime";

const overworld = getAtmosphereTypeDefinition("overworld");

describe("the sky dome's colors", () => {
  test("the zenith is deeper than the horizon by day", () => {
    const day = resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 1 });
    expect(day.zenith[2]).toBeGreaterThan(day.zenith[0]);
    expect(day.zenith[0]).toBeLessThan(day.sky[0]);
  });

  test("overcast greys the zenith too", () => {
    const clear = resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 1 });
    const cloudy = resolveAtmosphereLook({ atmosphere: "overworld", weather: "cloudy", daylight: 1 });
    expect(cloudy.zenith[0]).toBeGreaterThan(clear.zenith[0]);
    expect(cloudy.zenith[2]).toBeLessThan(clear.zenith[2]);
  });
});

describe("the dusk glow", () => {
  test("peaks with the sun on the horizon and is gone at noon and midnight", () => {
    expect(getDuskGlowFactor(0.5)).toBe(1);
    expect(getDuskGlowFactor(1)).toBe(0);
    expect(getDuskGlowFactor(0)).toBe(0);
  });

  test("warms the horizon at sunset under a clear sky", () => {
    const dusk = resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 0.5 });
    expect(dusk.dusk_glow).toEqual(hexToRgb(overworld.look.dusk_glow));
    expect(dusk.dusk_glow_strength).toBe(1);
    // The horizon is pulled a little toward the glow
    const plain = resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 0.5 });
    expect(plain.sky[0]).toBeGreaterThan(
      0.5 * (hexToRgb(overworld.look.sky_day)[0] + hexToRgb(overworld.look.sky_night)[0]) * (1 - DUSK_GLOW_HORIZON_TINT),
    );
  });

  test("cloud dulls it and a cavern has none", () => {
    const clear = resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 0.5 });
    const storm = resolveAtmosphereLook({ atmosphere: "overworld", weather: "storm", daylight: 0.5 });
    expect(storm.dusk_glow_strength).toBeLessThan(clear.dusk_glow_strength * 0.3);
    const cavern = resolveAtmosphereLook({ atmosphere: "cavern", weather: "clear", daylight: 0.5 });
    expect(cavern.dusk_glow_strength).toBe(0);
  });
});

describe("fog, mist and view distance", () => {
  test("the overworld fogs at its view distance and not without one", () => {
    expect(resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 1 }).fog).toBeNull();
    const fog = resolveAtmosphereLook({
      atmosphere: "overworld",
      weather: "clear",
      daylight: 1,
      view_distance: 50,
    }).fog;
    expect(fog!.far).toBeLessThanOrEqual(50);
  });

  test("fog weather closes the world in far tighter than rain", () => {
    const opts = { atmosphere: "overworld", daylight: 1, view_distance: 100 } as const;
    const fog = resolveAtmosphereLook({ ...opts, weather: "fog" }).fog!;
    const rain = resolveAtmosphereLook({ ...opts, weather: "rain" }).fog!;
    expect(fog.far).toBeLessThan(rain.far);
  });

  test("a morning mist thickens the fog at sunrise", () => {
    const opts = { atmosphere: "overworld", weather: "clear", daylight: 0.5, view_distance: 100 } as const;
    const dawn = resolveAtmosphereLook({ ...opts, phase: SUNRISE_PHASE });
    const dusk = resolveAtmosphereLook({ ...opts, phase: 0.5 });
    expect(dawn.mist).toBeCloseTo(overworld.look.dawn_mist);
    expect(dusk.mist).toBe(0);
    expect(dawn.fog!.far).toBeLessThan(dusk.fog!.far);
  });
});

describe("the moon", () => {
  test("a full moon lights a clear night and a new moon does not", () => {
    const full = resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 0, moon_cycle_phase: 0.5 });
    const fresh = resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 0, moon_cycle_phase: 0 });
    expect(full.moon_light).toBeCloseTo(1);
    expect(fresh.moon_light).toBeCloseTo(0);
    expect(full.ambient_intensity - fresh.ambient_intensity).toBeCloseTo(MOONLIGHT_AMBIENT);
  });

  test("cloud hides the moonlight; daylight drowns it", () => {
    const cloudy = resolveAtmosphereLook({ atmosphere: "overworld", weather: "cloudy", daylight: 0, moon_cycle_phase: 0.5 });
    expect(cloudy.moon_light).toBe(0);
    const day = resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 1, moon_cycle_phase: 0.5 });
    expect(day.moon_light).toBe(0);
    expect(day.moon_visibility).toBeGreaterThan(0);
  });
});

describe("clouds, wind, precipitation and lightning", () => {
  test("follow the weather under an open sky", () => {
    for (const condition of listWeatherConditionDefinitions()) {
      const look = resolveAtmosphereLook({ atmosphere: "overworld", weather: condition.id, daylight: 1 });
      expect(look.cloud_cover).toBe(condition.cloud_cover);
      expect(look.wind_strength).toBe(condition.wind_strength);
      expect(look.lightning_per_minute).toBe(condition.lightning_per_minute);
      expect(look.precipitation).toBe(condition.precipitation);
    }
  });

  test("only a storm throws lightning, and it rains harder than rain", () => {
    const storm = getWeatherConditionDefinition("storm");
    expect(storm.lightning_per_minute).toBeGreaterThan(0);
    expect(storm.precipitation_intensity).toBeGreaterThan(getWeatherConditionDefinition("rain").precipitation_intensity);
    for (const condition of listWeatherConditionDefinitions()) {
      if (condition.id !== "storm") {
        expect(condition.lightning_per_minute).toBe(0);
      }
      expect(condition.precipitation === "none").toBe(condition.precipitation_intensity === 0);
    }
  });

  test("a cavern has no clouds, wind or lightning", () => {
    const look = resolveAtmosphereLook({ atmosphere: "cavern", weather: "clear", daylight: 0 });
    expect(look.cloud_cover).toBe(0);
    expect(look.wind_strength).toBe(0);
    expect(look.lightning_per_minute).toBe(0);
  });

  test("every weather field is in range", () => {
    for (const condition of listWeatherConditionDefinitions()) {
      for (const value of [condition.cloud_cover, condition.wind_strength, condition.overcast]) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(1);
      }
      expect(condition.precipitation_intensity).toBeGreaterThanOrEqual(0);
    }
  });
});
