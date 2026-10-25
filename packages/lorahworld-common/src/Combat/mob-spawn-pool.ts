// mob-spawn-pool.ts
//
// Which mob types the world's ambient spawner may put out, and how it picks
// one. Pure functions over the mob type registry, shared by the server's
// spawner (`GameState/simulation/spawn-mobs.ts`) and the wiki, which quotes
// the same odds the simulation rolls.
//
// A spawn attempt reads how dark the world is (`isWorldDark`, see
// `@/Atmosphere/world-light`) into a spawn light and rolls among the types
// that come out in that light — the monsters at night, the animals (and
// the odd bear) by day — less any whose temperament the world's mob
// spawning setting keeps out, and less any that only spawn on other ground
// than the spot it picked (the turkeys of the autumn forests). A roll
// landing on a type with no population room left (its temperament's cap,
// or its own `max_per_world`) spawns nothing that time, so a rare type
// stays rare however full the rest is.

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
import type { TerrainType } from "@/Terrain";
import { getWeightedShare, pickWeighted } from "./weighted-pick";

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
 * Whether a mob type may spawn on ground of this terrain type: any ground
 * for a type without a `spawn_terrain`, else only one of those. `null` is
 * ground the spawner could not read (unloaded), where only the types that
 * spawn anywhere may appear.
 */
export function canMobSpawnOnTerrain(
  definition: MobTypeDefinition,
  terrain_type: TerrainType | null,
): boolean {
  if (!definition.spawn_terrain) {
    return true;
  }
  return terrain_type !== null && definition.spawn_terrain.includes(terrain_type);
}

/** The candidates that may spawn on ground of this terrain type. */
export function filterMobsSpawningOnTerrain(
  candidates: readonly MobTypeDefinition[],
  terrain_type: TerrainType | null,
): MobTypeDefinition[] {
  return candidates.filter((candidate) => canMobSpawnOnTerrain(candidate, terrain_type));
}

/**
 * How often a mob type is picked when the world spawns something in its
 * light on its own ground, as a share of the spawn weights of that light's
 * pool there (0 for a type that never spawns at random): a type that
 * spawns anywhere is quoted on ordinary ground — where no ground-bound
 * type competes — and a ground-bound one (the turkey) on the first ground
 * it spawns on, against everything that comes out there too.
 */
export function getMobSpawnShare(definition: MobTypeDefinition): number {
  return getWeightedShare(
    definition,
    filterMobsSpawningOnTerrain(
      listAmbientSpawnPool(definition.spawns_in),
      definition.spawn_terrain?.[0] ?? null,
    ),
  );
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
  return pickWeighted(candidates, roll);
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

/** How many of the given mobs are of this type. */
export function countMobsOfType(
  mobs: Iterable<{ mob_type_id: MobTypeId }>,
  mob_type_id: MobTypeId,
): number {
  let count: number = 0;
  for (const mob of mobs) {
    if (mob.mob_type_id === mob_type_id) {
      count += 1;
    }
  }
  return count;
}

/**
 * Whether a world holding these mobs has room for one more of this type:
 * below its temperament's population cap (the standard caps unless given
 * others — a blood moon night raises the hostile one) and, for a type with
 * a `max_per_world`, below that too.
 */
export function hasMobPopulationRoom(
  definition: MobTypeDefinition,
  mobs: readonly { mob_type_id: MobTypeId }[],
  caps: Readonly<Record<MobTemperament, number>> = MOB_POPULATION_CAPS,
): boolean {
  const temperamentCount: number = countMobsByTemperament(mobs)[definition.temperament];
  if (temperamentCount >= caps[definition.temperament]) {
    return false;
  }
  return (
    typeof definition.max_per_world !== "number" ||
    countMobsOfType(mobs, definition.mob_type_id) < definition.max_per_world
  );
}
