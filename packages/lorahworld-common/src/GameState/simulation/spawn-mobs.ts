import type { ServerMobState } from "@/Combat/ServerMobState";
import {
  listMobTypeDefinitions,
  type MobTypeDefinition,
} from "@/Combat/MobType";
import {
  MAX_MOBS_PER_WORLD,
  MOB_SPAWN_INTERVAL_SECONDS,
  MOB_SPAWN_MIN_RADIUS,
  MOB_SPAWN_MAX_RADIUS,
  secondsToTicks,
} from "@/Combat/combat-constants";
import type { TGroundHeightSampler } from "@/Terrain/TerrainGeometry";
import { groundSamplerForGameState } from "../ground-sampler";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";

/** Pick a mob type at random, weighted by each type's spawn weight. */
function pickWeightedMobType(): MobTypeDefinition {
  const definitions: readonly MobTypeDefinition[] = listMobTypeDefinitions();
  const totalWeight: number = definitions.reduce(
    (sum, definition) => sum + definition.spawn_weight,
    0,
  );
  let roll: number = Math.random() * totalWeight;
  for (const definition of definitions) {
    roll -= definition.spawn_weight;
    if (roll <= 0) {
      return definition;
    }
  }
  const fallback = definitions[definitions.length - 1];
  if (!fallback) {
    throw new Error("No mob types registered!");
  }
  return fallback;
}

/**
 * Top the world's mob population up on an interval: once the spawn tick
 * comes around, place one mob in a ring around a random living player
 * (near enough to find them, far enough not to appear on top of them),
 * up to the world's mob cap.
 *
 * Worlds with nobody alive in them neither spawn mobs nor accumulate spawn
 * debt, so an empty world does not fill with mobs and then dump them all on
 * the next player to arrive.
 */
export function spawnMobsIfDue(opts: ICombatSimulationOpts): void {
  const { state, config, logger, livingPlayers } = opts;
  // Peaceful worlds never spawn mobs (and accumulate no spawn debt, so
  // flipping a world back to standard starts its interval fresh).
  if (state.mob_spawning === "peaceful") {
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
  if (Object.keys(state.mobs).length >= MAX_MOBS_PER_WORLD) {
    return;
  }

  const anchorUid: string | undefined =
    livingPlayers[Math.floor(Math.random() * livingPlayers.length)];
  const anchorMovement = anchorUid
    ? state.player_positions[anchorUid]
    : undefined;
  if (!anchorMovement) {
    return;
  }
  const angle: number = Math.random() * Math.PI * 2;
  const radius: number =
    MOB_SPAWN_MIN_RADIUS +
    Math.random() * (MOB_SPAWN_MAX_RADIUS - MOB_SPAWN_MIN_RADIUS);
  const x: number = anchorMovement.position[0] + Math.sin(angle) * radius;
  const z: number = anchorMovement.position[2] + Math.cos(angle) * radius;
  const sampleGroundHeight: TGroundHeightSampler = groundSamplerForGameState(
    state,
    config.chunk_size,
  );
  const definition: MobTypeDefinition = pickWeightedMobType();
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
