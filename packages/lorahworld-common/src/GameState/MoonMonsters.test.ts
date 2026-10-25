import { describe, expect, test } from "bun:test";
import type { ILorahworldServerGameState } from "./game-state-schema";
import isValidGameState from "./is-valid-game-state";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import MockServerConfig from "@/tests/MockServerConfig";
import { worldWithPlayerAtOrigin } from "@/tests/ambient-spawn-test-world";
import { countMobsByTemperament, MOB_POPULATION_CAPS } from "@/Combat/mob-spawn-pool";
import {
  MAX_HOSTILE_MOBS_PER_WORLD,
  MOB_SPAWN_INTERVAL_SECONDS,
  secondsToTicks,
} from "@/Combat/combat-constants";
import {
  BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER,
  FULL_MOON_MONSTER_SPAWN_MULTIPLIER,
  MOON_CYCLE_DAYS,
  isBloodMoon,
} from "@/Atmosphere/moon";
import { getWorldDayLengthMs, getWorldTimeOfDayPhase } from "@/WorldTime";
import {
  getMoonlitMobPopulationCaps,
  getMoonlitMobSpawnIntervalSeconds,
} from "@/Combat/moonlit-mob-spawning";
import { resolveMoonMonsterSpawnMultiplier } from "./simulation/moon-monster-spawns";

const config = MockServerConfig;
const DAY: number = getWorldDayLengthMs(config);

/** Midnight of the full moon in cycle `cycle` (a new world's first night is cycle 0). */
function fullMoonMidnight(cycle: number): number {
  return (0.75 + cycle * MOON_CYCLE_DAYS) * DAY;
}
const cycles: number[] = Array.from({ length: 40 }, (_, i) => i);
const BLOOD_MOON_MIDNIGHT: number = fullMoonMidnight(
  cycles.find((cycle) => isBloodMoon(fullMoonMidnight(cycle), DAY))!,
);
const FULL_MOON_MIDNIGHT: number = fullMoonMidnight(
  cycles.find((cycle) => !isBloodMoon(fullMoonMidnight(cycle), DAY))!,
);
/** A midnight a few nights after a full moon: no moon to speak of. */
const ORDINARY_MIDNIGHT: number = FULL_MOON_MIDNIGHT + 3 * DAY;

/** Stamp the world's clock the way the game loop does every tick. */
function setClock(builder: LorahworldServerGameStateBuilder, world_time_ms: number): void {
  builder.setDaylightCycle(getWorldTimeOfDayPhase(world_time_ms, DAY));
  builder.setWorldTime(world_time_ms);
}

/** Run spawn attempts until the world stops gaining monsters; returns how many it holds. */
function fillWithMonsters(
  builder: LorahworldServerGameStateBuilder,
  state: ILorahworldServerGameState,
  attempts: number = MAX_HOSTILE_MOBS_PER_WORLD * BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER * 6,
): number {
  builder.maybeSpawnMobs(); // schedules the first attempt
  for (let attempt = 0; attempt < attempts; attempt++) {
    state.server_tick = state.next_mob_spawn_tick!;
    builder.maybeSpawnMobs();
  }
  expect(isValidGameState(state)).toBeTrue();
  return countMobsByTemperament(Object.values(state.mobs)).hostile;
}

describe("The moon and the night's monsters", () => {
  test("the world's clock is stamped onto the state", () => {
    const { builder, state } = worldWithPlayerAtOrigin();
    setClock(builder, BLOOD_MOON_MIDNIGHT);
    expect(state.world_time_ms).toBe(BLOOD_MOON_MIDNIGHT);
    expect(isValidGameState(state)).toBeTrue();
  });

  test("a blood moon night fills the world with more monsters than an ordinary night", () => {
    const blood = worldWithPlayerAtOrigin();
    setClock(blood.builder, BLOOD_MOON_MIDNIGHT);
    const ordinary = worldWithPlayerAtOrigin();
    setClock(ordinary.builder, ORDINARY_MIDNIGHT);

    expect(fillWithMonsters(ordinary.builder, ordinary.state)).toBe(MAX_HOSTILE_MOBS_PER_WORLD);
    expect(fillWithMonsters(blood.builder, blood.state)).toBe(
      Math.round(MAX_HOSTILE_MOBS_PER_WORLD * BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER),
    );
  });

  test("an ordinary full moon's light keeps a few of them in", () => {
    const { builder, state } = worldWithPlayerAtOrigin();
    setClock(builder, FULL_MOON_MIDNIGHT);
    expect(fillWithMonsters(builder, state)).toBe(
      Math.round(MAX_HOSTILE_MOBS_PER_WORLD * FULL_MOON_MONSTER_SPAWN_MULTIPLIER),
    );
  });

  test("monsters come quicker under a blood moon", () => {
    const { builder, state } = worldWithPlayerAtOrigin();
    setClock(builder, BLOOD_MOON_MIDNIGHT);
    builder.maybeSpawnMobs();
    const first: number = state.next_mob_spawn_tick!;
    expect(first - state.server_tick).toBe(
      secondsToTicks(MOB_SPAWN_INTERVAL_SECONDS / BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER, config.tickrate),
    );
  });

  test("a world with no clock stamped, or no moon in its sky, is untouched", () => {
    const at = (world_time_ms?: number, atmosphere: "overworld" | "cavern" = "overworld") =>
      resolveMoonMonsterSpawnMultiplier({ atmosphere, weather: "clear", world_time_ms }, config);
    expect(at(undefined)).toBe(1);
    expect(at(BLOOD_MOON_MIDNIGHT, "cavern")).toBe(1);
    expect(at(BLOOD_MOON_MIDNIGHT)).toBe(BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER);
    // By day the blood moon is down, and the day's spawning is its own
    expect(at(BLOOD_MOON_MIDNIGHT + 0.4 * DAY)).toBe(1);
  });

  test("cloud hides an ordinary full moon's light, but not a blood moon's monsters", () => {
    const under = (weather: "clear" | "fog" | "rain", world_time_ms: number) =>
      resolveMoonMonsterSpawnMultiplier({ atmosphere: "overworld", weather, world_time_ms }, config);
    expect(under("clear", FULL_MOON_MIDNIGHT)).toBe(FULL_MOON_MONSTER_SPAWN_MULTIPLIER);
    expect(under("rain", FULL_MOON_MIDNIGHT)).toBe(1);
    const foggy = under("fog", FULL_MOON_MIDNIGHT);
    expect(foggy).toBeGreaterThan(FULL_MOON_MONSTER_SPAWN_MULTIPLIER);
    expect(foggy).toBeLessThan(1);
    expect(under("rain", BLOOD_MOON_MIDNIGHT)).toBe(BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER);
  });

  test("the caps and the pace follow the multiplier, the animals' cap untouched", () => {
    expect(getMoonlitMobPopulationCaps(1)).toBe(MOB_POPULATION_CAPS);
    const blood = getMoonlitMobPopulationCaps(BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER);
    expect(blood.hostile).toBe(MAX_HOSTILE_MOBS_PER_WORLD * BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER);
    expect(blood.passive).toBe(MOB_POPULATION_CAPS.passive);
    expect(getMoonlitMobPopulationCaps(0.0001).hostile).toBe(1);
    expect(getMoonlitMobSpawnIntervalSeconds(BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER)).toBeLessThan(
      MOB_SPAWN_INTERVAL_SECONDS,
    );
    expect(getMoonlitMobSpawnIntervalSeconds(FULL_MOON_MONSTER_SPAWN_MULTIPLIER)).toBeGreaterThan(
      MOB_SPAWN_INTERVAL_SECONDS,
    );
  });
});
