import type { MobTypeDefinition } from "@/Combat/MobType";
import {
  MOB_SPAWN_INTERVAL_SECONDS,
  secondsToTicks,
} from "@/Combat/combat-constants";
import {
  allowsAnyMobs,
  getMobSpawnLight,
  hasMobPopulationRoom,
  isMobTemperamentAllowed,
  listAmbientSpawnPool,
  pickWeightedMobType,
} from "@/Combat/mob-spawn-pool";
import { isWorldDark } from "@/Atmosphere/world-light";
import type { TGroundHeightSampler } from "@/Terrain/TerrainGeometry";
import { groundSamplerForGameState } from "../ground-sampler";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { findMobSpawnSpot } from "./mob-spawn-placement";
import { createSpawnedMob } from "./create-spawned-mob";

/**
 * The mob type a spawn attempt puts out, if any: a weighted roll among the
 * types that come out in the world's current light (the monsters in the
 * dark; the animals, and the odd bear, by day) less any whose temperament
 * the world's mob spawning setting keeps out (a peaceful world's monsters).
 * A roll landing on a type with no population room left — its
 * temperament's cap, or its own `max_per_world` — spawns nothing this
 * time, so a rare type stays as rare as its weight however full the rest
 * of the world is.
 */
function rollMobTypeToSpawn(
  opts: ICombatSimulationOpts,
): MobTypeDefinition | null {
  const { state } = opts;
  const definition: MobTypeDefinition | null = pickWeightedMobType(
    listAmbientSpawnPool(getMobSpawnLight(isWorldDark(state))).filter((candidate) =>
      isMobTemperamentAllowed(state.mob_spawning, candidate.temperament),
    ),
  );
  return definition && hasMobPopulationRoom(definition, Object.values(state.mobs))
    ? definition
    : null;
}

/**
 * Top the world's mob population up on an interval: once the spawn tick
 * comes around, roll a type that comes out in the world's current light —
 * hostile monsters only in the dark (night, a dark enough storm, a cavern),
 * animals (and the odd bear) by day — that the world's mob spawning setting
 * lets in (a peaceful world only ever gets its animals) and that has
 * population room left (see {@link rollMobTypeToSpawn}), and place it, in
 * a variant rolled from its type's, in a ring around a random living
 * player, clear of every living player (see `findMobSpawnSpot`).
 *
 * Worlds with nobody alive in them neither spawn mobs nor accumulate spawn
 * debt, so an empty world does not fill with mobs and then dump them all on
 * the next player to arrive.
 */
export function spawnMobsIfDue(opts: ICombatSimulationOpts): void {
  const { state, config, logger, livingPlayers } = opts;
  // A world that lets no mob in at all (`no-mobs`) never spawns one, and
  // accumulates no spawn debt, so flipping it back starts its interval fresh.
  if (!allowsAnyMobs(state.mob_spawning)) {
    delete state.next_mob_spawn_tick;
    return;
  }
  if (livingPlayers.length === 0) {
    delete state.next_mob_spawn_tick;
    return;
  }
  const server_tick: number = state.server_tick;
  const spawnInterval: number = secondsToTicks(
    MOB_SPAWN_INTERVAL_SECONDS,
    config.tickrate,
  );
  const next_mob_spawn_tick: number | undefined = state.next_mob_spawn_tick;
  if (typeof next_mob_spawn_tick !== "number") {
    state.next_mob_spawn_tick = server_tick + spawnInterval;
    return;
  }
  if (server_tick < next_mob_spawn_tick) {
    return;
  }
  state.next_mob_spawn_tick = server_tick + spawnInterval;

  const definition: MobTypeDefinition | null = rollMobTypeToSpawn(opts);
  if (!definition) {
    return;
  }
  const spot = findMobSpawnSpot(state, livingPlayers);
  if (!spot) {
    return;
  }
  const { x, z } = spot;
  const sampleGroundHeight: TGroundHeightSampler = groundSamplerForGameState(
    state,
    config.chunk_size,
  );
  const mob = createSpawnedMob({
    definition,
    position: [x, sampleGroundHeight(x, z), z],
    facing_yaw: Math.random() * Math.PI * 2,
    server_tick,
  });
  state.mobs[mob.mob_id] = mob;
  if (config.debug) {
    logger.verbose(
      `Spawned ${definition.mob_type_id}` +
        (mob.variant_id ? ` (${mob.variant_id})` : "") +
        ` '${mob.mob_id}' at ` +
        `(${x.toFixed(2)},${mob.position[1].toFixed(2)},${z.toFixed(2)})`,
    );
  }
}

export default spawnMobsIfDue;
