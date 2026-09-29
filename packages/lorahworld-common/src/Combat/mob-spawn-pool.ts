// mob-spawn-pool.ts
//
// Which mob types the world's ambient spawner may put out, and how it picks
// one. Pure functions over the mob type registry, shared by the server's
// spawner (`GameState/simulation/spawn-mobs.ts`) and the wiki, which quotes
// the same odds the simulation rolls.
//
// A spawn attempt reads how dark the world is (`isWorldDark`, see
// `@/Atmosphere/world-light`) into a spawn light, draws from the types that
// come out in that light — the monsters at night, the animals by day — and
// skips any type whose temperament the world's mob spawning setting keeps
// out, or that is already at its population cap.

import {
  getMobTypeDefinition,
  listMobTypeDefinitions,
  type MobSpawnLight,
  type MobTemperament,
  type MobTypeDefinition,
  type MobTypeId,
} from "./MobType";
import {
  MAX_HOSTILE_MOBS_PER_WORLD,
  MAX_PASSIVE_MOBS_PER_WORLD,
} from "./combat-constants";
import type { MobSpawningSetting } from "@/WorldDefinition";

/**
 * Which temperaments each per-world mob spawning setting lets in:
 * `standard` every mob, `peaceful` only the animals, `no-mobs` nothing.
 * Both the ambient spawner and the structures' garrisons honour it, and
 * switching a world's setting clears the mobs it no longer lets in.
 */
export const MOB_SPAWNING_TEMPERAMENTS: Readonly<
  Record<MobSpawningSetting, readonly MobTemperament[]>
> = Object.freeze({
  standard: ["hostile", "passive"],
  peaceful: ["passive"],
  "no-mobs": [],
});

/** Whether a world with this mob spawning setting lets mobs of this temperament in. */
export function isMobTemperamentAllowed(
  mob_spawning: MobSpawningSetting,
  temperament: MobTemperament,
): boolean {
  return MOB_SPAWNING_TEMPERAMENTS[mob_spawning].includes(temperament);
}

/** Whether a world with this mob spawning setting lets any mob in at all. */
export function allowsAnyMobs(mob_spawning: MobSpawningSetting): boolean {
  return MOB_SPAWNING_TEMPERAMENTS[mob_spawning].length > 0;
}

/** How many mobs of each temperament a world holds at most. */
export const MOB_POPULATION_CAPS: Readonly<Record<MobTemperament, number>> =
  Object.freeze({
    hostile: MAX_HOSTILE_MOBS_PER_WORLD,
    passive: MAX_PASSIVE_MOBS_PER_WORLD,
  });

/** The spawn light a world is in: `darkness` when it is dark, else `daylight`. */
export function getMobSpawnLight(is_dark: boolean): MobSpawnLight {
  return is_dark ? "darkness" : "daylight";
}

/**
 * Every mob type the ambient spawner rolls between in a given light: those
 * that come out in it and have a spawn weight (garrison-only types, weight
 * 0, never appear at random).
 */
export function listAmbientSpawnPool(
  light: MobSpawnLight,
): readonly MobTypeDefinition[] {
  return listMobTypeDefinitions().filter(
    (definition) => definition.spawns_in === light && definition.spawn_weight > 0,
  );
}

/**
 * How often a mob type is picked when the world spawns something in its
 * light, as a share of the spawn weights of that light's pool (0 for a type
 * that never spawns at random).
 */
export function getMobSpawnShare(definition: MobTypeDefinition): number {
  if (definition.spawn_weight <= 0) {
    return 0;
  }
  const totalWeight: number = listAmbientSpawnPool(definition.spawns_in).reduce(
    (sum, candidate) => sum + candidate.spawn_weight,
    0,
  );
  return totalWeight > 0 ? definition.spawn_weight / totalWeight : 0;
}

/**
 * Pick one of the candidates at random, weighted by their spawn weights;
 * null when there is nothing to pick. `roll` is a random source in [0, 1),
 * injectable so tests can pin the pick.
 */
export function pickWeightedMobType(
  candidates: readonly MobTypeDefinition[],
  roll: () => number = Math.random,
): MobTypeDefinition | null {
  const totalWeight: number = candidates.reduce(
    (sum, definition) => sum + Math.max(0, definition.spawn_weight),
    0,
  );
  if (totalWeight <= 0) {
    return null;
  }
  let remaining: number = roll() * totalWeight;
  let lastWeighted: MobTypeDefinition | null = null;
  for (const definition of candidates) {
    if (definition.spawn_weight <= 0) {
      continue;
    }
    lastWeighted = definition;
    remaining -= definition.spawn_weight;
    if (remaining < 0) {
      return definition;
    }
  }
  // Floating point left a sliver: the last weighted candidate takes it
  return lastWeighted;
}

/** How many of the given mobs there are of each temperament. */
export function countMobsByTemperament(
  mobs: Iterable<{ mob_type_id: MobTypeId }>,
): Record<MobTemperament, number> {
  const counts: Record<MobTemperament, number> = { hostile: 0, passive: 0 };
  for (const mob of mobs) {
    counts[getMobTypeDefinition(mob.mob_type_id).temperament] += 1;
  }
  return counts;
}
