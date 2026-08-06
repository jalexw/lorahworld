import { describe, expect, test } from "bun:test";
import {
  MIDNIGHT_PHASE,
  NOON_PHASE,
  SUNRISE_PHASE,
  SUNSET_PHASE,
  getDaylightFactor,
  getSunHeight,
  getWorldDayLengthMs,
  getWorldTimeOfDayPhase,
} from "./WorldTime";
import MockServerConfig from "./tests/MockServerConfig";

describe("getWorldDayLengthMs", () => {
  test("derives the real duration of an in-game day from the config", () => {
    // 24000 ticks at 25 ticks/sec = 960 real seconds per in-game day.
    expect(
      getWorldDayLengthMs({ tickrate: 25, ticks_per_game_day: 24000 }),
    ).toBe(960_000);
  });

  test("a day at the configured tick counts lasts ~30 real minutes", () => {
    // The day/night cycle is tuned to feel like a day rather than a few
    // minutes: IN_GAME_DAY_TICKS at the default tickrate is half an hour.
    expect(getWorldDayLengthMs(MockServerConfig)).toBe(30 * 60 * 1000);
  });

  test("rejects non-positive inputs", () => {
    expect(() =>
      getWorldDayLengthMs({ tickrate: 0, ticks_per_game_day: 24000 }),
    ).toThrow(RangeError);
    expect(() =>
      getWorldDayLengthMs({ tickrate: 25, ticks_per_game_day: 0 }),
    ).toThrow(RangeError);
  });
});

describe("getWorldTimeOfDayPhase", () => {
  const DAY = 960_000;

  test("a world's clock starts at sunrise", () => {
    expect(getWorldTimeOfDayPhase(0, DAY)).toBe(SUNRISE_PHASE);
  });

  test("wraps around whole days", () => {
    expect(getWorldTimeOfDayPhase(DAY, DAY)).toBe(0);
    expect(getWorldTimeOfDayPhase(DAY * 3.25, DAY)).toBeCloseTo(NOON_PHASE);
    expect(getWorldTimeOfDayPhase(DAY * 7.75, DAY)).toBeCloseTo(MIDNIGHT_PHASE);
  });

  test("always lands in [0, 1)", () => {
    for (const time of [0, 1, DAY - 1, DAY, DAY * 1000.999]) {
      const phase = getWorldTimeOfDayPhase(time, DAY);
      expect(phase).toBeGreaterThanOrEqual(0);
      expect(phase).toBeLessThan(1);
    }
  });

  test("rejects invalid inputs", () => {
    expect(() => getWorldTimeOfDayPhase(Number.NaN, DAY)).toThrow(RangeError);
    expect(() => getWorldTimeOfDayPhase(0, 0)).toThrow(RangeError);
    expect(() => getWorldTimeOfDayPhase(0, -DAY)).toThrow(RangeError);
  });
});

describe("getSunHeight", () => {
  test("peaks at noon and bottoms out at midnight", () => {
    expect(getSunHeight(NOON_PHASE)).toBeCloseTo(1);
    expect(getSunHeight(MIDNIGHT_PHASE)).toBeCloseTo(-1);
    expect(getSunHeight(SUNRISE_PHASE)).toBeCloseTo(0);
    expect(getSunHeight(SUNSET_PHASE)).toBeCloseTo(0);
  });
});

describe("getDaylightFactor", () => {
  test("full daylight at noon, none at midnight", () => {
    expect(getDaylightFactor(NOON_PHASE)).toBe(1);
    expect(getDaylightFactor(MIDNIGHT_PHASE)).toBe(0);
  });

  test("half daylight exactly at sunrise and sunset", () => {
    expect(getDaylightFactor(SUNRISE_PHASE)).toBeCloseTo(0.5);
    expect(getDaylightFactor(SUNSET_PHASE)).toBeCloseTo(0.5);
  });

  test("brightens through dawn and dims through dusk", () => {
    // Shortly before sunrise it is darker than shortly after.
    expect(getDaylightFactor(0.98)).toBeLessThan(getDaylightFactor(0.02));
    // Shortly before sunset it is brighter than shortly after.
    expect(getDaylightFactor(0.48)).toBeGreaterThan(getDaylightFactor(0.52));
  });

  test("always stays within [0, 1]", () => {
    for (let phase = 0; phase < 1; phase += 0.01) {
      const daylight = getDaylightFactor(phase);
      expect(daylight).toBeGreaterThanOrEqual(0);
      expect(daylight).toBeLessThanOrEqual(1);
    }
  });
});
