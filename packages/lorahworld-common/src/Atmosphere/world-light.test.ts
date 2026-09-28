import { describe, expect, test } from "bun:test";
import {
  DARKNESS_LIGHT_LEVEL,
  getWorldLightLevel,
  isWorldDark,
} from "./world-light";
import { getWeatherConditionDefinition } from "./WeatherCondition";
import {
  MIDNIGHT_PHASE,
  NOON_PHASE,
  SUNRISE_PHASE,
  SUNSET_PHASE,
} from "@/WorldTime";

describe("world light level", () => {
  test("the overworld is fully lit at noon and dark at midnight under clear skies", () => {
    expect(
      getWorldLightLevel({ atmosphere: "overworld", weather: "clear", daylight_cycle: NOON_PHASE }),
    ).toBeCloseTo(1);
    expect(
      getWorldLightLevel({ atmosphere: "overworld", weather: "clear", daylight_cycle: MIDNIGHT_PHASE }),
    ).toBeCloseTo(0);
    expect(isWorldDark({ atmosphere: "overworld", weather: "clear", daylight_cycle: NOON_PHASE })).toBeFalse();
    expect(isWorldDark({ atmosphere: "overworld", weather: "clear", daylight_cycle: MIDNIGHT_PHASE })).toBeTrue();
  });

  test("sunrise and sunset sit at half light, which is not yet dark", () => {
    for (const daylight_cycle of [SUNRISE_PHASE, SUNSET_PHASE]) {
      const level = getWorldLightLevel({ atmosphere: "overworld", weather: "clear", daylight_cycle });
      expect(level).toBeCloseTo(0.5);
      expect(level).toBeGreaterThan(DARKNESS_LIGHT_LEVEL);
    }
  });

  test("weather dims the day by its light multiplier, and rain makes dusk dark", () => {
    const rain = getWeatherConditionDefinition("rain").light_multiplier;
    expect(
      getWorldLightLevel({ atmosphere: "overworld", weather: "rain", daylight_cycle: NOON_PHASE }),
    ).toBeCloseTo(rain);
    // Clear skies are still light at sunset; a downpour is not
    expect(isWorldDark({ atmosphere: "overworld", weather: "rain", daylight_cycle: SUNSET_PHASE })).toBeTrue();
    // ...but even rain leaves the middle of the day light
    expect(isWorldDark({ atmosphere: "overworld", weather: "rain", daylight_cycle: NOON_PHASE })).toBeFalse();
  });

  test("a cavern is dark around the clock", () => {
    for (const daylight_cycle of [SUNRISE_PHASE, NOON_PHASE, SUNSET_PHASE, MIDNIGHT_PHASE]) {
      expect(getWorldLightLevel({ atmosphere: "cavern", weather: "clear", daylight_cycle })).toBe(0);
    }
  });

  test("a world whose clock has not been read counts as night", () => {
    expect(getWorldLightLevel({ atmosphere: "overworld", weather: "clear" })).toBe(0);
    expect(isWorldDark({ atmosphere: "overworld", weather: "clear" })).toBeTrue();
  });
});
