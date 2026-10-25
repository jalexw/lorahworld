import { describe, expect, test } from "bun:test";
import {
  MOON_DAYTIME_VISIBILITY,
  STARS_APPEAR_BELOW_DAYLIGHT,
  getMoonNightFactor,
  getStarlightFactor,
  resolveCelestialVisibility,
} from "./celestial-visibility";
import {
  getAtmosphereTypeDefinition,
  listAtmosphereTypeDefinitions,
  type IAtmosphereTypeDefinition,
} from "./AtmosphereType";
import {
  getWeatherConditionDefinition,
  listWeatherConditionDefinitions,
} from "./WeatherCondition";
import { resolveAtmosphereLook } from "./atmosphere-look";
import {
  getDaylightFactor,
  MIDNIGHT_PHASE,
  NOON_PHASE,
  SUNRISE_PHASE,
  SUNSET_PHASE,
} from "@/WorldTime";

const overworld = getAtmosphereTypeDefinition("overworld");
const cavern = getAtmosphereTypeDefinition("cavern");

describe("starlight factor", () => {
  test("no stars in daylight, all of them at full night", () => {
    expect(getStarlightFactor(1)).toBe(0);
    expect(getStarlightFactor(STARS_APPEAR_BELOW_DAYLIGHT)).toBe(0);
    expect(getStarlightFactor(0)).toBe(1);
  });

  test("stars brighten steadily as the daylight fades", () => {
    let previous: number = 0;
    for (let daylight = STARS_APPEAR_BELOW_DAYLIGHT; daylight >= 0; daylight -= 0.05) {
      const factor: number = getStarlightFactor(daylight);
      expect(factor).toBeGreaterThanOrEqual(previous);
      previous = factor;
    }
  });

  test("the stars come out between sunset and midnight and go in by sunrise", () => {
    expect(getStarlightFactor(getDaylightFactor(NOON_PHASE))).toBe(0);
    expect(getStarlightFactor(getDaylightFactor(SUNSET_PHASE))).toBe(0);
    expect(getStarlightFactor(getDaylightFactor(SUNRISE_PHASE))).toBe(0);
    expect(getStarlightFactor(getDaylightFactor(MIDNIGHT_PHASE))).toBe(1);
    // Dusk, a little after sunset: some stars, not all
    const dusk: number = getStarlightFactor(getDaylightFactor(SUNSET_PHASE + 0.02));
    expect(dusk).toBeGreaterThan(0);
    expect(dusk).toBeLessThan(1);
  });
});

describe("celestial visibility", () => {
  test("a clear overworld has its sun and, at night, its stars", () => {
    const clear = getWeatherConditionDefinition("clear");
    const day = resolveCelestialVisibility({ atmosphere: overworld, condition: clear, daylight: 1 });
    expect(day).toEqual({ sun: 1, stars: 0, moon: MOON_DAYTIME_VISIBILITY });
    const night = resolveCelestialVisibility({ atmosphere: overworld, condition: clear, daylight: 0 });
    expect(night).toEqual({ sun: 1, stars: 1, moon: 1 });
  });

  test("cloud, rain and storms hide the sun, the moon and the stars", () => {
    for (const weather of ["cloudy", "rain", "storm"] as const) {
      const condition = getWeatherConditionDefinition(weather);
      for (const daylight of [0, 0.25, 1]) {
        expect(
          resolveCelestialVisibility({ atmosphere: overworld, condition, daylight }),
        ).toEqual({ sun: 0, stars: 0, moon: 0 });
      }
    }
  });

  test("fog lets a pale sun, a pale moon and the brightest stars through", () => {
    const fog = getWeatherConditionDefinition("fog");
    const night = resolveCelestialVisibility({ atmosphere: overworld, condition: fog, daylight: 0 });
    expect(night.stars).toBeGreaterThan(0);
    expect(night.stars).toBeLessThan(0.5);
    expect(night.moon).toBe(fog.celestial_visibility);
  });

  test("the moon brightens before the stars come out and stays pale by day", () => {
    expect(getMoonNightFactor(1)).toBe(MOON_DAYTIME_VISIBILITY);
    expect(getMoonNightFactor(0)).toBe(1);
    // At sunset the moon is already brighter than its daytime self; the stars are not out
    const sunset: number = getDaylightFactor(SUNSET_PHASE);
    expect(getMoonNightFactor(sunset)).toBeGreaterThan(MOON_DAYTIME_VISIBILITY);
    expect(getStarlightFactor(sunset)).toBe(0);
  });

  test("a cavern (a dungeon world) never shows a sun or stars, whatever the weather or clock", () => {
    expect(cavern.look.sun).toBeFalse();
    expect(cavern.look.stars).toBeFalse();
    expect(cavern.look.moon).toBeFalse();
    for (const condition of listWeatherConditionDefinitions()) {
      for (const daylight of [0, 0.5, 1]) {
        expect(
          resolveCelestialVisibility({ atmosphere: cavern, condition, daylight }),
        ).toEqual({ sun: 0, stars: 0, moon: 0 });
      }
    }
    // Through the full resolver too, which pins a cavern at its night look
    const look = resolveAtmosphereLook({ atmosphere: "cavern", weather: "clear", daylight: 0 });
    expect(look.sun_visibility).toBe(0);
    expect(look.star_visibility).toBe(0);
    expect(look.moon_visibility).toBe(0);
  });

  test("an atmosphere without a daylight cycle has no sun even if its look names one", () => {
    const starryVoid: IAtmosphereTypeDefinition = {
      ...overworld,
      daylight_cycle: false,
    };
    const visibility = resolveCelestialVisibility({
      atmosphere: starryVoid,
      condition: getWeatherConditionDefinition("clear"),
      daylight: 0,
    });
    expect(visibility).toEqual({ sun: 0, stars: 1, moon: 1 });
  });

  test("the resolved look carries the sun and star visibility", () => {
    const night = resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 0 });
    expect(night.sun_visibility).toBe(1);
    expect(night.star_visibility).toBe(1);
    const cloudyNight = resolveAtmosphereLook({ atmosphere: "overworld", weather: "cloudy", daylight: 0 });
    expect(cloudyNight.sun_visibility).toBe(0);
    expect(cloudyNight.star_visibility).toBe(0);
    const day = resolveAtmosphereLook({ atmosphere: "overworld", weather: "clear", daylight: 1 });
    expect(day.sun_visibility).toBe(1);
    expect(day.star_visibility).toBe(0);
  });

  test("every weather condition's celestial visibility is a fraction, and only clear skies are fully clear", () => {
    for (const condition of listWeatherConditionDefinitions()) {
      expect(condition.celestial_visibility).toBeGreaterThanOrEqual(0);
      expect(condition.celestial_visibility).toBeLessThanOrEqual(1);
    }
    expect(getWeatherConditionDefinition("clear").celestial_visibility).toBe(1);
  });

  test("every atmosphere with a sun follows the clock", () => {
    for (const atmosphere of listAtmosphereTypeDefinitions()) {
      if (atmosphere.look.sun) {
        expect(atmosphere.daylight_cycle).toBeTrue();
      }
    }
  });
});
