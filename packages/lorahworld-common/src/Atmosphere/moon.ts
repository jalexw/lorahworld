// moon.ts
//
// The moon's cycle, read off a world's clock: it waxes from new to full and
// wanes back over `MOON_CYCLE_DAYS` in-game days, so every world (and every
// player in it) agrees on tonight's moon. Where it sits in the sky is the
// client's business (`celestial-sphere.ts` places it the cycle's share of a
// day behind the sun — beside the sun when new, opposite it when full); this
// says how much of it is lit, what the phase is called, whether tonight's
// full moon rises red, and what the moon does to the night's monsters (more
// under a blood moon, a few less in the light of an ordinary full moon).
// Pure, so it is unit-testable.

import { SUNSET_PHASE, getWorldTimeOfDayPhase } from "@/WorldTime";

/** In-game days from one new moon to the next. */
export const MOON_CYCLE_DAYS = 8 as const satisfies number;

/**
 * Where in the cycle a world's clock starts (in days), chosen so a brand new
 * world's first midnight (0.75 days in) has a full moon overhead.
 */
export const MOON_CYCLE_OFFSET_DAYS: number = MOON_CYCLE_DAYS / 2 - 0.75;

/** Every how many full moons, on average, one rises as a blood moon. */
export const BLOOD_MOON_EVERY_FULL_MOONS = 4 as const satisfies number;

export const MOON_PHASE_NAMES = [
  "new",
  "waxing_crescent",
  "first_quarter",
  "waxing_gibbous",
  "full",
  "waning_gibbous",
  "last_quarter",
  "waning_crescent",
] as const satisfies readonly string[];

export type MoonPhaseName = (typeof MOON_PHASE_NAMES)[number];

const MOON_PHASE_DISPLAY_NAMES: Readonly<Record<MoonPhaseName, string>> = {
  new: "New moon",
  waxing_crescent: "Waxing crescent",
  first_quarter: "First quarter",
  waxing_gibbous: "Waxing gibbous",
  full: "Full moon",
  waning_gibbous: "Waning gibbous",
  last_quarter: "Last quarter",
  waning_crescent: "Waning crescent",
};

function assertClock(world_time_ms: number, day_length_ms: number): void {
  if (!Number.isFinite(world_time_ms)) {
    throw new RangeError("'world_time_ms' must be a finite number!");
  }
  if (!(day_length_ms > 0) || !Number.isFinite(day_length_ms)) {
    throw new RangeError("'day_length_ms' must be a positive finite number!");
  }
}

/** Days into the moon's cycle since the world's clock began (not wrapped). */
function moonCycleDays(world_time_ms: number, day_length_ms: number): number {
  assertClock(world_time_ms, day_length_ms);
  return world_time_ms / day_length_ms + MOON_CYCLE_OFFSET_DAYS;
}

/**
 * How far through its cycle the moon is, in [0, 1): 0 new, 0.25 first
 * quarter, 0.5 full, 0.75 last quarter. Moves continuously, so the lit edge
 * creeps across the disc from night to night.
 */
export function getMoonCyclePhase(world_time_ms: number, day_length_ms: number): number {
  const cycles: number = moonCycleDays(world_time_ms, day_length_ms) / MOON_CYCLE_DAYS;
  const phase: number = cycles % 1;
  return phase < 0 ? phase + 1 : phase;
}

/** Which full cycle of the moon the clock is in (0 for the world's first). */
export function getMoonCycleIndex(world_time_ms: number, day_length_ms: number): number {
  return Math.floor(moonCycleDays(world_time_ms, day_length_ms) / MOON_CYCLE_DAYS);
}

/** The lit share of the moon's disc at a cycle phase, in [0, 1] (0 new, 1 full). */
export function getMoonIllumination(cycle_phase: number): number {
  return (1 - Math.cos(2 * Math.PI * cycle_phase)) / 2;
}

/** The named phase nearest a cycle phase (each holds for an eighth of the cycle). */
export function getMoonPhaseName(cycle_phase: number): MoonPhaseName {
  const wrapped: number = ((cycle_phase % 1) + 1) % 1;
  const index: number = Math.round(wrapped * MOON_PHASE_NAMES.length) % MOON_PHASE_NAMES.length;
  return MOON_PHASE_NAMES[index]!;
}

export function getMoonPhaseDisplayName(name: MoonPhaseName): string {
  return MOON_PHASE_DISPLAY_NAMES[name];
}

/** A 32-bit unsigned hash of an integer (the blood moon's dice). */
function hashCycle(cycle: number): number {
  let h: number = Math.imul((cycle | 0) ^ 0x6d2b79f5, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * Whether the moon is a blood moon right now: on average one full moon in
 * {@link BLOOD_MOON_EVERY_FULL_MOONS} rises red, for the day its phase reads
 * "full" — the same cycles on every world's clock, so every player in a
 * world sees it together.
 */
export function isBloodMoon(world_time_ms: number, day_length_ms: number): boolean {
  const phase: number = getMoonCyclePhase(world_time_ms, day_length_ms);
  if (getMoonPhaseName(phase) !== "full") {
    return false;
  }
  const cycle: number = getMoonCycleIndex(world_time_ms, day_length_ms);
  return hashCycle(cycle) % BLOOD_MOON_EVERY_FULL_MOONS === BLOOD_MOON_EVERY_FULL_MOONS - 1;
}

/**
 * How many times the usual number of monsters come out on a blood moon
 * night: the cap on hostile mobs is raised by it and they arrive this much
 * faster.
 */
export const BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER = 2 as const satisfies number;

/**
 * The same on an ordinary full-moon night: the moonlight keeps a few of the
 * monsters in, so the cap is lowered and they arrive a little slower.
 */
export const FULL_MOON_MONSTER_SPAWN_MULTIPLIER = 0.75 as const satisfies number;

/**
 * Whether the clock reads night — between sunset and sunrise, when the full
 * moon is up — which is when the moon has its say over the monsters.
 */
export function isMoonlitNight(world_time_ms: number, day_length_ms: number): boolean {
  return getWorldTimeOfDayPhase(world_time_ms, day_length_ms) >= SUNSET_PHASE;
}

/**
 * How the moon changes the number of monsters out at night, as a multiplier
 * on the ambient spawner's hostile cap and pace: {@link
 * BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER} through a blood moon night, {@link
 * FULL_MOON_MONSTER_SPAWN_MULTIPLIER} through any other full-moon night,
 * and 1 otherwise — by day, and on every night the moon is not full. Read
 * off the world's clock alone, so it is the same for every player in the
 * world; whether the world has a moon in its sky at all is the caller's
 * check (a cavern has none).
 */
export function getMoonMonsterSpawnMultiplier(world_time_ms: number, day_length_ms: number): number {
  if (!isMoonlitNight(world_time_ms, day_length_ms)) {
    return 1;
  }
  if (isBloodMoon(world_time_ms, day_length_ms)) {
    return BLOOD_MOON_MONSTER_SPAWN_MULTIPLIER;
  }
  const phase: number = getMoonCyclePhase(world_time_ms, day_length_ms);
  return getMoonPhaseName(phase) === "full" ? FULL_MOON_MONSTER_SPAWN_MULTIPLIER : 1;
}
