import { describe, expect, test } from "bun:test";
import {
  MIDNIGHT_PHASE,
  NOON_PHASE,
  SUNRISE_PHASE,
  SUNSET_PHASE,
  formatDaylightCycleClock,
  getDaylightFactor,
  getSunHeight,
  getWorldDayLengthMs,
  getWorldDaylightCyclePhase,
  getWorldTimeEpochMsForPhase,
  getWorldTimeOfDayPhase,
  normalizeDaylightCyclePhase,
  resolveWorldTimeEpochMs,
  type IWorldDayLengthConfig,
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

describe("normalizeDaylightCyclePhase", () => {
  test("passes through phases already in [0, 1)", () => {
    expect(normalizeDaylightCyclePhase(0)).toBe(0);
    expect(normalizeDaylightCyclePhase(NOON_PHASE)).toBe(NOON_PHASE);
  });

  test("wraps a full day (and beyond) back around", () => {
    expect(normalizeDaylightCyclePhase(1)).toBe(0);
    expect(normalizeDaylightCyclePhase(3.5)).toBeCloseTo(SUNSET_PHASE);
  });

  test("wraps negatives backwards through the day", () => {
    expect(normalizeDaylightCyclePhase(-0.25)).toBeCloseTo(MIDNIGHT_PHASE);
  });

  test("rejects non-finite input", () => {
    expect(() => normalizeDaylightCyclePhase(Number.NaN)).toThrow(RangeError);
    expect(() => normalizeDaylightCyclePhase(Number.POSITIVE_INFINITY)).toThrow(
      RangeError,
    );
  });
});

describe("getWorldTimeEpochMsForPhase", () => {
  const DAY = 960_000;
  const NOW = 1_700_000_000_000;

  test("rebases the clock so the world reads the requested phase right now", () => {
    for (const phase of [SUNRISE_PHASE, NOON_PHASE, SUNSET_PHASE, MIDNIGHT_PHASE]) {
      const epoch = getWorldTimeEpochMsForPhase({
        phase,
        at_ms: NOW,
        day_length_ms: DAY,
      });
      expect(getWorldTimeOfDayPhase(NOW - epoch, DAY)).toBeCloseTo(phase);
    }
  });

  test("the clock keeps running from the time it was set to", () => {
    const epoch = getWorldTimeEpochMsForPhase({
      phase: NOON_PHASE,
      at_ms: NOW,
      day_length_ms: DAY,
    });
    // A quarter of a day after being set to noon, the world is at sunset.
    expect(getWorldTimeOfDayPhase(NOW + DAY * 0.25 - epoch, DAY)).toBeCloseTo(
      SUNSET_PHASE,
    );
  });

  test("rejects invalid inputs", () => {
    expect(() =>
      getWorldTimeEpochMsForPhase({ phase: 0, at_ms: NOW, day_length_ms: 0 }),
    ).toThrow(RangeError);
    expect(() =>
      getWorldTimeEpochMsForPhase({
        phase: 0,
        at_ms: Number.NaN,
        day_length_ms: DAY,
      }),
    ).toThrow(RangeError);
  });
});

describe("resolveWorldTimeEpochMs", () => {
  const DAY = 960_000;
  const NOW = 1_700_000_000_000;

  test("uses the world's own epoch when its time was never overridden", () => {
    expect(
      resolveWorldTimeEpochMs({
        time_epoch_ms: NOW,
        day_length_ms: DAY,
        time_override: null,
      }),
    ).toBe(NOW);
    expect(
      resolveWorldTimeEpochMs({ time_epoch_ms: NOW, day_length_ms: DAY }),
    ).toBe(NOW);
  });

  test("rebases onto the last manual override", () => {
    const appliedAt: number = NOW - DAY * 0.1;
    const epoch: number = resolveWorldTimeEpochMs({
      // The original epoch is irrelevant once the time has been set.
      time_epoch_ms: NOW - DAY * 12345,
      day_length_ms: DAY,
      time_override: { phase: MIDNIGHT_PHASE, applied_at_ms: appliedAt },
    });
    expect(getWorldTimeOfDayPhase(appliedAt - epoch, DAY)).toBeCloseTo(
      MIDNIGHT_PHASE,
    );
    // ...and it has advanced by the real time elapsed since.
    expect(getWorldTimeOfDayPhase(NOW - epoch, DAY)).toBeCloseTo(
      MIDNIGHT_PHASE + 0.1,
    );
  });

  test("rejects a non-finite world epoch", () => {
    expect(() =>
      resolveWorldTimeEpochMs({
        time_epoch_ms: Number.NaN,
        day_length_ms: DAY,
      }),
    ).toThrow(RangeError);
  });
});

describe("getWorldDaylightCyclePhase", () => {
  // One in-game day = 60_000 real ms, for easy arithmetic.
  const CONFIG: IWorldDayLengthConfig = {
    tickrate: 40,
    ticks_per_game_day: 2400,
  };
  const DAY_LENGTH_MS: number = getWorldDayLengthMs(CONFIG);

  test("a brand new world wakes up at sunrise", () => {
    expect(
      getWorldDaylightCyclePhase({
        world: { time_epoch_ms: 0, time_override: null },
        config: CONFIG,
        now_ms: 0,
      }),
    ).toBe(SUNRISE_PHASE);
  });

  test("a quarter day after the epoch it is noon", () => {
    expect(
      getWorldDaylightCyclePhase({
        world: { time_epoch_ms: 0, time_override: null },
        config: CONFIG,
        now_ms: DAY_LENGTH_MS / 4,
      }),
    ).toBeCloseTo(NOON_PHASE);
  });

  test("whole days wrap back around to sunrise", () => {
    expect(
      getWorldDaylightCyclePhase({
        world: { time_epoch_ms: 0, time_override: null },
        config: CONFIG,
        now_ms: 3 * DAY_LENGTH_MS,
      }),
    ).toBeCloseTo(SUNRISE_PHASE);
  });

  test("a manual time override rebases the clock", () => {
    // The world was set to midnight half a day ago, so it reads noon now.
    expect(
      getWorldDaylightCyclePhase({
        world: {
          time_epoch_ms: 0,
          time_override: {
            phase: MIDNIGHT_PHASE,
            applied_at_ms: DAY_LENGTH_MS,
          },
        },
        config: CONFIG,
        now_ms: DAY_LENGTH_MS * 1.5,
      }),
    ).toBeCloseTo(NOON_PHASE);
  });
});

describe("formatDaylightCycleClock", () => {
  test.each([
    [SUNRISE_PHASE, "06:00"],
    [NOON_PHASE, "12:00"],
    [SUNSET_PHASE, "18:00"],
    [MIDNIGHT_PHASE, "00:00"],
  ])("phase %p reads %p", (phase: number, expected: string) => {
    expect(formatDaylightCycleClock(phase)).toBe(expected);
  });

  test("a phase of 1 wraps around to sunrise", () => {
    expect(formatDaylightCycleClock(1)).toBe("06:00");
  });

  test("in-between phases floor to the containing minute", () => {
    // 0.9 of a day past sunrise: 6h + 21.6h = 27.6h -> 03:36.
    expect(formatDaylightCycleClock(0.9)).toBe("03:36");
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
