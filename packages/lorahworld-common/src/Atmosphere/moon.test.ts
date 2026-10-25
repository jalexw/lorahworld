import { describe, expect, test } from "bun:test";
import {
  BLOOD_MOON_EVERY_FULL_MOONS,
  BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER,
  FULL_MOON_MONSTER_SPAWN_MULTIPLIER,
  MOON_CYCLE_DAYS,
  MOON_PHASE_NAMES,
  getMoonCycleIndex,
  getMoonCyclePhase,
  getMoonIllumination,
  getMoonMonsterSpawnMultiplier,
  getMoonPhaseDisplayName,
  getMoonPhaseName,
  isBloodMoon,
  isMoonlitNight,
} from "./moon";

const DAY = 600_000;

describe("the moon's cycle", () => {
  test("a new world's first midnight has a full moon", () => {
    const firstMidnight = 0.75 * DAY;
    expect(getMoonCyclePhase(firstMidnight, DAY)).toBeCloseTo(0.5);
    expect(getMoonPhaseName(getMoonCyclePhase(firstMidnight, DAY))).toBe("full");
  });

  test("the cycle repeats every MOON_CYCLE_DAYS days and stays in [0, 1)", () => {
    for (const t of [0, 0.3 * DAY, 5.5 * DAY, -2 * DAY]) {
      const phase = getMoonCyclePhase(t, DAY);
      expect(phase).toBeGreaterThanOrEqual(0);
      expect(phase).toBeLessThan(1);
      expect(getMoonCyclePhase(t + MOON_CYCLE_DAYS * DAY, DAY)).toBeCloseTo(phase);
    }
  });

  test("the cycle index counts whole cycles", () => {
    const a = getMoonCycleIndex(0.75 * DAY, DAY);
    expect(getMoonCycleIndex(0.75 * DAY + MOON_CYCLE_DAYS * DAY, DAY)).toBe(a + 1);
  });

  test("illumination runs from dark at new moon to lit at full", () => {
    expect(getMoonIllumination(0)).toBeCloseTo(0);
    expect(getMoonIllumination(0.25)).toBeCloseTo(0.5);
    expect(getMoonIllumination(0.5)).toBeCloseTo(1);
    expect(getMoonIllumination(0.75)).toBeCloseTo(0.5);
  });

  test("each named phase holds for an eighth of the cycle", () => {
    MOON_PHASE_NAMES.forEach((name, i) => {
      expect(getMoonPhaseName(i / MOON_PHASE_NAMES.length)).toBe(name);
      expect(getMoonPhaseDisplayName(name).length).toBeGreaterThan(0);
    });
    expect(getMoonPhaseName(0.99)).toBe("new");
  });

  test("bad clocks throw", () => {
    expect(() => getMoonCyclePhase(Number.NaN, DAY)).toThrow(RangeError);
    expect(() => getMoonCyclePhase(0, 0)).toThrow(RangeError);
  });
});

describe("blood moons", () => {
  test("only a full moon can be a blood moon", () => {
    for (let day = 0; day < MOON_CYCLE_DAYS * 12; day += 0.25) {
      const t = day * DAY;
      if (isBloodMoon(t, DAY)) {
        expect(getMoonPhaseName(getMoonCyclePhase(t, DAY))).toBe("full");
      }
    }
  });

  test("about one full moon in BLOOD_MOON_EVERY_FULL_MOONS rises red", () => {
    let blood = 0;
    const cycles = 400;
    for (let cycle = 0; cycle < cycles; cycle++) {
      const fullMidnight = (0.75 + cycle * MOON_CYCLE_DAYS) * DAY;
      if (isBloodMoon(fullMidnight, DAY)) {
        blood++;
      }
    }
    expect(blood / cycles).toBeGreaterThan(1 / BLOOD_MOON_EVERY_FULL_MOONS - 0.08);
    expect(blood / cycles).toBeLessThan(1 / BLOOD_MOON_EVERY_FULL_MOONS + 0.08);
  });
});

describe("the moon and the night's monsters", () => {
  /** Midnight of the full moon in cycle `cycle` (the first is a new world's first night). */
  function fullMoonMidnight(cycle: number): number {
    return (0.75 + cycle * MOON_CYCLE_DAYS) * DAY;
  }
  const bloodCycle: number = Array.from({ length: 40 }, (_, i) => i).find((cycle) =>
    isBloodMoon(fullMoonMidnight(cycle), DAY),
  )!;
  const ordinaryCycle: number = Array.from({ length: 40 }, (_, i) => i).find(
    (cycle) => !isBloodMoon(fullMoonMidnight(cycle), DAY),
  )!;

  test("night runs from sunset to sunrise", () => {
    expect(isMoonlitNight(0.5 * DAY, DAY)).toBe(true);
    expect(isMoonlitNight(0.75 * DAY, DAY)).toBe(true);
    expect(isMoonlitNight(0.99 * DAY, DAY)).toBe(true);
    expect(isMoonlitNight(1 * DAY, DAY)).toBe(false);
    expect(isMoonlitNight(0.25 * DAY, DAY)).toBe(false);
  });

  test("a blood moon night brings out more monsters, all night long", () => {
    expect(bloodCycle).toBeDefined();
    for (const offset of [-0.24, -0.1, 0, 0.1, 0.24]) {
      expect(getMoonMonsterSpawnMultiplier(fullMoonMidnight(bloodCycle) + offset * DAY, DAY)).toBe(
        BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER,
      );
    }
    expect(BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER).toBeGreaterThan(1);
  });

  test("an ordinary full moon's light keeps a few of them in", () => {
    expect(getMoonMonsterSpawnMultiplier(fullMoonMidnight(ordinaryCycle), DAY)).toBe(
      FULL_MOON_MONSTER_SPAWN_MULTIPLIER,
    );
    expect(FULL_MOON_MONSTER_SPAWN_MULTIPLIER).toBeLessThan(1);
    expect(FULL_MOON_MONSTER_SPAWN_MULTIPLIER).toBeGreaterThan(0);
  });

  test("by day, and on nights the moon is not full, the moon changes nothing", () => {
    // The noon either side of a blood moon night (the day its phase reads full)
    expect(getMoonMonsterSpawnMultiplier(fullMoonMidnight(bloodCycle) - 0.4 * DAY, DAY)).toBe(1);
    expect(getMoonMonsterSpawnMultiplier(fullMoonMidnight(bloodCycle) + 0.4 * DAY, DAY)).toBe(1);
    for (let night = 1; night < MOON_CYCLE_DAYS; night++) {
      expect(getMoonMonsterSpawnMultiplier(fullMoonMidnight(ordinaryCycle) + night * DAY, DAY)).toBe(1);
    }
  });
});
