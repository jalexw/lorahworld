import type { ServerMobState } from "@/Combat/ServerMobState";
import type { MobTypeDefinition } from "@/Combat/MobType";
import {
  MOB_SPAWN_INTERVAL_SECONDS,
  secondsToTicks,
} from "@/Combat/combat-constants";
import {
  allowsAnyMobs,
  countMobsByTemperament,
  getMobSpawnLight,
  isMobTemperamentAllowed,
  listAmbientSpawnPool,
  MOB_POPULATION_CAPS,
  pickWeightedMobType,
} from "@/Combat/mob-spawn-pool";
import { isWorldDark } from "@/Atmosphere/world-light";
import type { TGroundHeightSampler } from "@/Terrain/TerrainGeometry";
import { groundSamplerForGameState } from "../ground-sampler";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { findMobSpawnSpot } from "./mob-spawn-placement";

/**
 * The mob types a spawn attempt may pick right now: the ones that come out
 * in the world's current light (the monsters in the dark, the animals by
 * day), less any whose temperament the world's mob spawning setting keeps
 * out (a peaceful world's monsters) or has hit its population cap.
 */
function listSpawnCandidates(
  opts: ICombatSimulationOpts,
): readonly MobTypeDefinition[] {
  const { state } = opts;
  const counts = countMobsByTemperament(Object.values(state.mobs));
  return listAmbientSpawnPool(getMobSpawnLight(isWorldDark(state))).filter(
    (definition) =>
      isMobTemperamentAllowed(state.mob_spawning, definition.temperament) &&
      counts[definition.temperament] < MOB_POPULATION_CAPS[definition.temperament],
  );
}

/**
 * Top the world's mob population up on an interval: once the spawn tick
 * comes around, pick a type that comes out in the world's current light —
 * hostile monsters only in the dark (night, a dark enough storm, a cavern),
 * animals by day — that the world's mob spawning setting lets in (a
 * peaceful world only ever gets its animals), under its temperament's
 * population cap, and place it in a ring around a random living player,
 * clear of every living player (see `findMobSpawnSpot`).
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

  const definition: MobTypeDefinition | null = pickWeightedMobType(
    listSpawnCandidates(opts),
  );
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
  const facing_yaw: number = Math.random() * Math.PI * 2;
  const mob: ServerMobState = {
    mob_id: crypto.randomUUID(),
    mob_type_id: definition.mob_type_id,
    position: [x, sampleGroundHeight(x, z), z],
    velocity: [0, 0, 0],
    health: definition.max_health,
    facing_yaw,
    wander_yaw: facing_yaw,
    next_wander_tick: server_tick,
  };
  state.mobs[mob.mob_id] = mob;
  if (config.debug) {
    logger.verbose(
      `Spawned ${definition.mob_type_id} '${mob.mob_id}' at ` +
        `(${x.toFixed(2)},${mob.position[1].toFixed(2)},${z.toFixed(2)})`,
    );
  }
}

export default spawnMobsIfDue;
