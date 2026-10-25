// moonlit-mob-spawning.ts
//
// How the moon's multiplier on the night's monsters (see
// `getMoonMonsterSpawnMultiplier` in `Atmosphere/moon.ts`) turns into the
// ambient spawner's numbers: the hostile population cap scaled by it, and
// the time between spawn attempts divided by it — so a blood moon night
// holds more monsters and fills up quicker, and an ordinary full moon's
// light keeps a few in. The animals' cap is never touched. Pure; the
// spawner (`GameState/simulation/spawn-mobs.ts`) and the wiki read it.

import type { MobTemperament } from "./MobType";
import { MAX_HOSTILE_MOBS_PER_WORLD, MOB_SPAWN_INTERVAL_SECONDS } from "./combat-constants";
import { MOB_POPULATION_CAPS } from "./mob-spawn-pool";

/**
 * The population caps under a moon multiplier: the hostile cap scaled by it
 * (rounded, never below one), the animals' untouched.
 */
export function getMoonlitMobPopulationCaps(
  moon_multiplier: number,
): Readonly<Record<MobTemperament, number>> {
  if (moon_multiplier === 1) {
    return MOB_POPULATION_CAPS;
  }
  return {
    ...MOB_POPULATION_CAPS,
    hostile: Math.max(1, Math.round(MAX_HOSTILE_MOBS_PER_WORLD * moon_multiplier)),
  };
}

/** Seconds between spawn attempts under a moon multiplier: more monsters come quicker. */
export function getMoonlitMobSpawnIntervalSeconds(moon_multiplier: number): number {
  return MOB_SPAWN_INTERVAL_SECONDS / Math.max(0.01, moon_multiplier);
}
