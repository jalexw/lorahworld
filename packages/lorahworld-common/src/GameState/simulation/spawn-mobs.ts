import type { MobTemperament, MobTypeDefinition } from "@/Combat/MobType";
import { secondsToTicks } from "@/Combat/combat-constants";
import {
  allowsAnyMobs,
  filterMobsSpawningOnTerrain,
  getMobSpawnLight,
  hasMobPopulationRoom,
  isMobTemperamentAllowed,
  listAmbientSpawnPool,
  pickWeightedMobType,
} from "@/Combat/mob-spawn-pool";
import { isWorldDark } from "@/Atmosphere/world-light";
import type { TerrainType } from "@/Terrain";
import type { TGroundHeightSampler } from "@/Terrain/TerrainGeometry";
import {
  groundSamplerForGameState,
  worldCollisionForGameState,
} from "../ground-sampler";
import { surfaceTerrainTypeAt } from "../surface-terrain";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { findMobSpawnSpot } from "./mob-spawn-placement";
import { createSpawnedMob } from "./create-spawned-mob";
import {
  getMoonlitMobPopulationCaps,
  getMoonlitMobSpawnIntervalSeconds,
} from "@/Combat/moonlit-mob-spawning";
import { resolveMoonMonsterSpawnMultiplier } from "./moon-monster-spawns";

/**
 * Every type a spawn attempt could put out right now, on any ground: the
 * types that come out in the world's current light (the monsters in the
 * dark; the animals, and the odd bear, by day) less any whose temperament
 * the world's mob spawning setting keeps out (a peaceful world's monsters).
 */
function listSpawnCandidates(
  opts: ICombatSimulationOpts,
): readonly MobTypeDefinition[] {
  const { state } = opts;
  return listAmbientSpawnPool(getMobSpawnLight(isWorldDark(state))).filter((candidate) =>
    isMobTemperamentAllowed(state.mob_spawning, candidate.temperament),
  );
}

/**
 * The mob type a spawn attempt puts out on ground of this terrain type, if
 * any: a weighted roll among the candidates that may spawn there (every
 * type that spawns on any ground, plus those bound to this ground — the
 * turkeys of the autumn forests). A roll landing on a type with no
 * population room left — its temperament's cap (the hostile one moved by
 * tonight's moon), or its own `max_per_world` — spawns nothing this time,
 * so a rare type stays as rare as its weight however full the rest of the
 * world is.
 */
function rollMobTypeToSpawn(
  opts: ICombatSimulationOpts,
  candidates: readonly MobTypeDefinition[],
  terrain_type: TerrainType | null,
  caps: Readonly<Record<MobTemperament, number>>,
): MobTypeDefinition | null {
  const definition: MobTypeDefinition | null = pickWeightedMobType(
    filterMobsSpawningOnTerrain(candidates, terrain_type),
  );
  return definition && hasMobPopulationRoom(definition, Object.values(opts.state.mobs), caps)
    ? definition
    : null;
}

/**
 * Top the world's mob population up on an interval: once the spawn tick
 * comes around, pick a spot in a ring around a random living player, clear
 * of every living player (see `findMobSpawnSpot`), then roll a type that
 * comes out in the world's current light — hostile monsters only in the
 * dark (night, a dark enough storm, a cavern), animals (and the odd bear)
 * by day — that the world's mob spawning setting lets in (a peaceful world
 * only ever gets its animals), that may spawn on the ground at that spot
 * (a turkey only on the autumn forests' fallen leaves) and that has
 * population room left (see {@link rollMobTypeToSpawn}), and place it
 * there in a variant rolled from its type's. Tonight's moon moves the
 * monsters' cap and the interval (see `moon-monster-spawns.ts`): a blood
 * moon night fills the world with more of them, quicker.
 *
 * Worlds with nobody alive in them neither spawn mobs nor accumulate spawn
 * debt, so an empty world does not fill with mobs and then dump them all on
 * the next player to arrive.
 */
export function spawnMobsIfDue(opts: ICombatSimulationOpts): void {
  const { state, config, logger, livingPlayers } = opts;
  // A world that lets no mob in at all (`no-mobs`) never spawns one, and
  // accumulates no spawn debt, so flipping it back starts its interval fresh.
  // Nor does a dungeon: its monsters are its roster, and nothing else (see
  // simulation/dungeon/advance-dungeon.ts).
  if (!allowsAnyMobs(state.mob_spawning) || state.dungeon) {
    delete state.next_mob_spawn_tick;
    return;
  }
  if (livingPlayers.length === 0) {
    delete state.next_mob_spawn_tick;
    return;
  }
  const server_tick: number = state.server_tick;
  const moon: number = resolveMoonMonsterSpawnMultiplier(state, config);
  const spawnInterval: number = secondsToTicks(
    getMoonlitMobSpawnIntervalSeconds(moon),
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

  const candidates = listSpawnCandidates(opts);
  if (candidates.length === 0) {
    return;
  }
  // Nothing spawns in open water (it would only drown, or be stranded)
  const world = worldCollisionForGameState(state, config.chunk_size);
  const spot = findMobSpawnSpot(
    state,
    livingPlayers,
    Math.random,
    (x, z): boolean => (world.sampleWaterLevel?.(x, z) ?? null) === null,
  );
  if (!spot) {
    return;
  }
  const { x, z } = spot;
  const definition: MobTypeDefinition | null = rollMobTypeToSpawn(
    opts,
    candidates,
    surfaceTerrainTypeAt(state, config.chunk_size, x, z),
    getMoonlitMobPopulationCaps(moon),
  );
  if (!definition) {
    return;
  }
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
