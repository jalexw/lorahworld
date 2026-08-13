import { describe, expect, test } from "bun:test";
import {
  formatDaylightCycleClock,
  getWorldDaylightCyclePhase,
} from "./WorldClock";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import {
  MIDNIGHT_PHASE,
  NOON_PHASE,
  SUNRISE_PHASE,
  SUNSET_PHASE,
  getWorldDayLengthMs,
  type IWorldDayLengthConfig,
} from "@lorahworld/common/WorldTime";

// One in-game day = 60_000 real ms, for easy arithmetic.
const CONFIG: IWorldDayLengthConfig = { tickrate: 40, ticks_per_game_day: 2400 };
const DAY_LENGTH_MS: number = getWorldDayLengthMs(CONFIG);

function world(overrides: Partial<WorldDefinition> = {}): WorldDefinition {
  return {
    type: "world-definition",
    id: "lorahworld",
    name: "lorahworld",
    terrain_generator: "biome_v1",
    time_epoch_ms: 0,
    time_override: null,
    ...overrides,
  };
}

describe("getWorldDaylightCyclePhase", () => {
  test("a brand new world wakes up at sunrise", () => {
    expect(
      getWorldDaylightCyclePhase({ world: world(), config: CONFIG, now_ms: 0 }),
    ).toBe(SUNRISE_PHASE);
  });

  test("a quarter day after the epoch it is noon", () => {
    expect(
      getWorldDaylightCyclePhase({
        world: world(),
        config: CONFIG,
        now_ms: DAY_LENGTH_MS / 4,
      }),
    ).toBeCloseTo(NOON_PHASE);
  });

  test("whole days wrap back around to sunrise", () => {
    expect(
      getWorldDaylightCyclePhase({
        world: world(),
        config: CONFIG,
        now_ms: 3 * DAY_LENGTH_MS,
      }),
    ).toBeCloseTo(SUNRISE_PHASE);
  });

  test("a manual time override rebases the clock", () => {
    // The world was set to midnight half a day ago, so it reads noon now.
    const overridden = world({
      time_override: {
        phase: MIDNIGHT_PHASE,
        applied_at_ms: DAY_LENGTH_MS,
        applied_by_uid: null,
      },
    });
    expect(
      getWorldDaylightCyclePhase({
        world: overridden,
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
