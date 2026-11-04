import { describe, expect, test } from "bun:test";
import { MAX_WIND_SPEED } from "@/game/world/atmosphere/wind";
import { MUFFLE_OPEN_HZ } from "../live-audio-api";
import {
  createAmbienceInputs,
  createAmbienceMix,
  DRONE_MAX_GAIN,
  MUFFLE_UNDERWATER_HZ,
  RAIN_MAX_GAIN,
  resolveAmbienceMix,
  RUMBLE_MAX_GAIN,
  type IAmbienceInputs,
  type IAmbienceMix,
} from "./ambience-mix";

/** A clear, still morning over a meadow, with overrides. */
function mixFor(overrides: Partial<IAmbienceInputs> = {}): IAmbienceMix {
  return resolveAmbienceMix({
    ...createAmbienceInputs(),
    daylight: 0.8,
    phase: 0.1,
    ground: "GRASS",
    wind_speed: 1,
    wind_gust: 0.5,
    ...overrides,
  });
}

const GAIN_KEYS = ["wind_gain", "whistle_gain", "rain_gain", "surf_gain", "fire_gain", "fountain_gain", "drone_gain", "rumble_gain"] as const;
const DENSITY_KEYS = ["birds", "crickets", "crackles", "drips"] as const;

describe("resolveAmbienceMix", () => {
  test("writes into the mix it is given (no allocation per frame)", () => {
    const out = createAmbienceMix();
    expect(resolveAmbienceMix(createAmbienceInputs(), out)).toBe(out);
  });

  test("every gain is modest and every density in [0, 1], whatever the inputs", () => {
    const extremes: Partial<IAmbienceInputs>[] = [
      { precipitation: 1.6, wind_speed: MAX_WIND_SPEED, wind_gust: 1, ground_height: 40, near_water: 1, water_expanse: 1, campfire: 1, fountain: 1 },
      { atmosphere: "cavern", underwater: true, campfire: 1, fountain: 1 },
      { precipitation: Number.NaN, wind_speed: Number.POSITIVE_INFINITY, snow: -3, ground_height: Number.NaN },
    ];
    for (const extreme of extremes) {
      const mix = mixFor(extreme);
      for (const key of GAIN_KEYS) {
        expect(mix[key]).toBeGreaterThanOrEqual(0);
        expect(mix[key]).toBeLessThanOrEqual(0.75);
      }
      for (const key of DENSITY_KEYS) {
        expect(mix[key]).toBeGreaterThanOrEqual(0);
        expect(mix[key]).toBeLessThanOrEqual(1);
      }
    }
  });

  describe("wind", () => {
    test("rises in level and pitch as it blows harder", () => {
      const calm = mixFor({ wind_speed: 0.5 });
      const gale = mixFor({ wind_speed: MAX_WIND_SPEED });
      expect(gale.wind_gain).toBeGreaterThan(calm.wind_gain * 4);
      expect(gale.wind_hz).toBeGreaterThan(calm.wind_hz);
    });

    test("is louder high up, where a whistle sounds even in still air", () => {
      const lowland = mixFor({ wind_speed: 0, ground_height: 0 });
      const peak = mixFor({ wind_speed: 0, ground_height: 20 });
      expect(peak.wind_gain).toBeGreaterThan(lowland.wind_gain);
      expect(lowland.whistle_gain).toBe(0);
      expect(peak.whistle_gain).toBeGreaterThan(0);
      // ... a soft one: a gale on the peak whistles louder
      expect(mixFor({ wind_speed: MAX_WIND_SPEED, ground_height: 20 }).whistle_gain).toBeGreaterThan(peak.whistle_gain);
    });

    test("drops under a roof and nearly vanishes under water", () => {
      const open = mixFor({ wind_speed: 6 });
      expect(mixFor({ wind_speed: 6, sheltered: true }).wind_gain).toBeLessThan(open.wind_gain * 0.5);
      expect(mixFor({ wind_speed: 6, underwater: true }).wind_gain).toBeLessThan(open.wind_gain * 0.2);
    });
  });

  describe("rain", () => {
    test("is silent in dry weather, heavier in a storm than in rain", () => {
      expect(mixFor({ precipitation: 0 }).rain_gain).toBe(0);
      const rain = mixFor({ precipitation: 1, weather: "rain" });
      const storm = mixFor({ precipitation: 1.6, weather: "storm" });
      expect(rain.rain_gain).toBeGreaterThan(0);
      expect(storm.rain_gain).toBeCloseTo(RAIN_MAX_GAIN, 6);
      expect(storm.rain_gain).toBeGreaterThan(rain.rain_gain);
    });

    test("falls silent as the precipitation turns to snow", () => {
      expect(mixFor({ precipitation: 1, snow: 1 }).rain_gain).toBe(0);
      expect(mixFor({ precipitation: 1, snow: 0.5 }).rain_gain).toBeLessThan(mixFor({ precipitation: 1 }).rain_gain);
    });

    test("is muffled to a quieter patter under a roof", () => {
      const open = mixFor({ precipitation: 1 });
      const roof = mixFor({ precipitation: 1, sheltered: true });
      expect(roof.rain_gain).toBeLessThan(open.rain_gain);
      expect(roof.rain_hz).toBeLessThan(1000);
      expect(open.rain_hz).toBeGreaterThan(4000);
    });
  });

  describe("surf", () => {
    test("is heard only near open water, louder by the open sea than a pond", () => {
      expect(mixFor({ near_water: 0 }).surf_gain).toBe(0);
      const pond = mixFor({ near_water: 1, water_expanse: 0.05, time: 0 });
      const sea = mixFor({ near_water: 1, water_expanse: 0.9, time: 0 });
      expect(sea.surf_gain).toBeGreaterThan(pond.surf_gain);
    });

    test("swells and falls back with the waves", () => {
      const levels: number[] = [];
      for (let t = 0; t < 30; t += 0.5) {
        levels.push(mixFor({ near_water: 1, water_expanse: 1, time: t }).surf_gain);
      }
      expect(Math.max(...levels)).toBeGreaterThan(Math.min(...levels) * 2);
    });
  });

  describe("birdsong", () => {
    test("sings by day over grass in clear weather, never at night", () => {
      expect(mixFor().birds).toBeGreaterThan(0.5);
      expect(mixFor({ daylight: 0, phase: 0.75 }).birds).toBe(0);
    });

    test("falls silent in rain and storms and thins in cloud and fog", () => {
      const clear = mixFor().birds;
      expect(mixFor({ weather: "rain", precipitation: 1 }).birds).toBe(0);
      expect(mixFor({ weather: "storm", precipitation: 1.6 }).birds).toBe(0);
      expect(mixFor({ weather: "cloudy" }).birds).toBeLessThan(clear);
      expect(mixFor({ weather: "fog" }).birds).toBeLessThan(mixFor({ weather: "cloudy" }).birds);
    });

    test("lives over grass and woods, not on ice or open water", () => {
      expect(mixFor({ ground: "ICE" }).birds).toBe(0);
      expect(mixFor({ ground: "OCEAN" }).birds).toBe(0);
      expect(mixFor({ ground: null }).birds).toBe(0);
      expect(mixFor({ ground: "AUTUMN_GRASS" }).birds).toBeGreaterThan(mixFor({ ground: "SAND" }).birds);
    });

    test("is busiest in the dawn chorus, with a lull in the noon heat", () => {
      const dawn = mixFor({ daylight: 1, phase: 0.04 }).birds;
      const noon = mixFor({ daylight: 1, phase: 0.25 }).birds;
      const afternoon = mixFor({ daylight: 1, phase: 0.38 }).birds;
      expect(dawn).toBeGreaterThan(afternoon);
      expect(noon).toBeLessThan(afternoon);
    });
  });

  describe("crickets", () => {
    test("chirp at night over grass in mild weather, not by day", () => {
      expect(mixFor({ daylight: 0, phase: 0.75 }).crickets).toBeGreaterThan(0.5);
      expect(mixFor({ daylight: 1 }).crickets).toBe(0);
    });

    test("not on snow, not in rain", () => {
      const night = { daylight: 0, phase: 0.75 } as const;
      expect(mixFor({ ...night, ground: "SNOW" }).crickets).toBe(0);
      expect(mixFor({ ...night, snow: 1 }).crickets).toBe(0);
      expect(mixFor({ ...night, weather: "rain", precipitation: 1 }).crickets).toBe(0);
    });
  });

  test("a campfire's roar and crackles follow how close it is", () => {
    expect(mixFor({ campfire: 0 }).fire_gain).toBe(0);
    expect(mixFor({ campfire: 0 }).crackles).toBe(0);
    expect(mixFor({ campfire: 1 }).fire_gain).toBeGreaterThan(mixFor({ campfire: 0.3 }).fire_gain);
    expect(mixFor({ campfire: 0.6 }).crackles).toBeCloseTo(0.6, 6);
  });

  test("a fountain babbles as loud as it is near, burbling up and down in level and pitch", () => {
    expect(mixFor({ fountain: 0 }).fountain_gain).toBe(0);
    expect(mixFor({ fountain: 1 }).fountain_gain).toBeGreaterThan(mixFor({ fountain: 0.3 }).fountain_gain);
    const pitches = new Set<number>();
    const gains = new Set<number>();
    for (let time = 0; time < 3; time += 0.1) {
      const mix = mixFor({ fountain: 1, time });
      pitches.add(Math.round(mix.fountain_hz / 50));
      gains.add(Math.round(mix.fountain_gain * 1000));
      expect(mix.fountain_hz).toBeGreaterThanOrEqual(1500);
      expect(mix.fountain_hz).toBeLessThanOrEqual(2500);
    }
    expect(pitches.size).toBeGreaterThan(5);
    expect(gains.size).toBeGreaterThan(5);
    expect(mixFor({ fountain: 1, underwater: true }).fountain_gain).toBeLessThan(mixFor({ fountain: 1 }).fountain_gain);
  });

  test("a cavern drones and drips, with no wind, rain, birds or crickets", () => {
    const cave = mixFor({ atmosphere: "cavern", wind_speed: 5, precipitation: 1, daylight: 0 });
    expect(cave.drone_gain).toBe(DRONE_MAX_GAIN);
    expect(cave.drips).toBe(1);
    expect(cave.wind_gain).toBe(0);
    expect(cave.whistle_gain).toBe(0);
    expect(cave.rain_gain).toBe(0);
    expect(cave.birds).toBe(0);
    expect(cave.crickets).toBe(0);
    expect(mixFor().drone_gain).toBe(0);
    expect(mixFor().drips).toBe(0);
  });

  test("under water everything is low-passed under a muffled rumble, and the calls stop", () => {
    const dry = mixFor({ campfire: 1 });
    const under = mixFor({ underwater: true, campfire: 1 });
    expect(dry.muffle_hz).toBe(MUFFLE_OPEN_HZ);
    expect(dry.rumble_gain).toBe(0);
    expect(under.muffle_hz).toBe(MUFFLE_UNDERWATER_HZ);
    expect(under.rumble_gain).toBe(RUMBLE_MAX_GAIN);
    expect(under.birds).toBe(0);
    expect(under.crackles).toBe(0);
  });
});
