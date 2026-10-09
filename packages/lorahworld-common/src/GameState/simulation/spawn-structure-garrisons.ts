import type { ServerMobState } from "@/Combat/ServerMobState";
import { getMobTypeDefinition } from "@/Combat/MobType";
import { secondsToTicks } from "@/Combat/combat-constants";
import { isMobTemperamentAllowed } from "@/Combat/mob-spawn-pool";
import ChunkCoordinates from "@/ChunkCoordinates";
import {
  isKnownTerrainGeneratorId,
  resolveTerrainGenerator,
  type IChunkTerrainGenerator,
  type IGenerateChunkTerrainContext,
} from "@/Terrain/ChunkTerrainGenerator";
import { hashStringToSeed } from "@/Terrain/ChunkTerrainGenerator/noise";
import type { TGroundHeightSampler } from "@/Terrain/TerrainGeometry";
import { blockCellCenter } from "@/Blocks/Block";
import {
  getStructureDefinition,
  listStructureDefinitions,
  structureSiteKey,
  STRUCTURE_GARRISON_CHECK_INTERVAL_SECONDS,
  type IStructureDefinition,
  type IStructurePlan,
  type StructureSiteState,
} from "@/Structures";
import { groundSamplerForGameState } from "../ground-sampler";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { createSpawnedMob } from "./create-spawned-mob";

/** The structures planned in the chunks within `radius` of a world position. */
export function listStructuresNear(
  generator: IChunkTerrainGenerator,
  context: IGenerateChunkTerrainContext,
  position: readonly [number, number, number],
  radius: number,
): IStructurePlan[] {
  if (!generator.planChunkStructures) {
    return [];
  }
  const chunk_size: number = context.config.chunk_size;
  const chunkRadius: number = Math.ceil(radius / chunk_size);
  const centre = ChunkCoordinates.fromWorldPositionTuple(
    [position[0], position[1], position[2]],
    chunk_size,
  );
  const plans: IStructurePlan[] = [];
  for (let dx = -chunkRadius; dx <= chunkRadius; dx++) {
    for (let dy = -chunkRadius; dy <= chunkRadius; dy++) {
      const chunk = new ChunkCoordinates({
        chunk_x: centre.x + dx,
        chunk_y: centre.y + dy,
        chunk_size,
      });
      plans.push(...generator.planChunkStructures(chunk, context));
    }
  }
  return plans;
}

/** How many guards a structure posts in all. */
export function structureGarrisonSize(definition: IStructureDefinition): number {
  return definition.garrison.reduce((sum, entry) => sum + entry.count, 0);
}

/** The widest trigger radius of any structure: how far out to look. */
function widestTriggerRadius(): number {
  return Math.max(
    0,
    ...listStructureDefinitions().map((definition) => definition.trigger_radius),
  );
}

/** Whether a living player stands within a structure's trigger radius. */
function isStructureTriggered(
  opts: ICombatSimulationOpts,
  plan: IStructurePlan,
  definition: IStructureDefinition,
): boolean {
  const ax: number = blockCellCenter(plan.anchor[0]);
  const az: number = blockCellCenter(plan.anchor[2]);
  return opts.livingPlayers.some((uid) => {
    const movement = opts.state.player_positions[uid];
    return (
      !!movement &&
      Math.hypot(movement.position[0] - ax, movement.position[2] - az) <=
        definition.trigger_radius
    );
  });
}

/**
 * Post the guards a site is missing (its garrison size less those alive
 * and those slain) in a ring around its anchor, each with the anchor as
 * its home, and record them on the site.
 */
function postMissingGuards(
  opts: ICombatSimulationOpts,
  site: StructureSiteState,
  definition: IStructureDefinition,
  sampleGroundHeight: TGroundHeightSampler,
): void {
  const { state, config, logger } = opts;
  const key = structureSiteKey(site);
  const total: number = structureGarrisonSize(definition);
  let missing: number = Math.max(0, total - site.slain - site.mob_ids.length);
  const ax: number = blockCellCenter(site.anchor[0]);
  const az: number = blockCellCenter(site.anchor[2]);
  const home: [number, number, number] = [ax, sampleGroundHeight(ax, az), az];
  for (const garrison of definition.garrison) {
    for (let i = 0; i < garrison.count && missing > 0; i++) {
      missing -= 1;
      // Spread the guards round the structure, a little unevenly
      const angle: number =
        ((site.mob_ids.length + site.slain) / total) * Math.PI * 2 +
        Math.random() * 0.5;
      const x: number = ax + Math.sin(angle) * definition.garrison_spawn_radius;
      const z: number = az + Math.cos(angle) * definition.garrison_spawn_radius;
      // Face the fire (or the totem) it was posted to guard
      const facing_yaw: number = Math.atan2(ax - x, az - z);
      const mob: ServerMobState = {
        ...createSpawnedMob({
          definition: getMobTypeDefinition(garrison.mob_type_id),
          position: [x, sampleGroundHeight(x, z), z],
          facing_yaw,
          server_tick: state.server_tick,
        }),
        home_position: home,
        structure_site_key: key,
      };
      state.mobs[mob.mob_id] = mob;
      site.mob_ids.push(mob.mob_id);
      if (config.debug) {
        logger.verbose(
          `Posted ${garrison.mob_type_id} '${mob.mob_id}' at ${definition.structure_id} '${key}'`,
        );
      }
    }
  }
}

/**
 * Man one triggered structure: start its site record on the first visit,
 * wait out the respawn timer once the whole garrison has been slain, and
 * otherwise post whichever guards are missing.
 */
function manStructure(
  opts: ICombatSimulationOpts,
  plan: IStructurePlan,
  definition: IStructureDefinition,
  sampleGroundHeight: () => TGroundHeightSampler,
): void {
  const { state, config } = opts;
  const server_tick: number = state.server_tick;
  const key = structureSiteKey(plan);
  const site: StructureSiteState = (state.structure_sites[key] ??= {
    structure_id: plan.structure_id,
    anchor: plan.anchor,
    mob_ids: [],
    slain: 0,
  });
  const total: number = structureGarrisonSize(definition);
  if (site.slain >= total) {
    // Cleared: stand empty for the respawn time, then garrison afresh
    if (typeof site.respawn_at_tick !== "number") {
      site.respawn_at_tick =
        server_tick + secondsToTicks(definition.respawn_seconds, config.tickrate);
      return;
    }
    if (server_tick < site.respawn_at_tick) {
      return;
    }
    site.mob_ids = [];
    site.slain = 0;
    delete site.respawn_at_tick;
  }
  // Guards that vanished without dying (despawned while nobody was near)
  // are forgotten, so they count as missing and are posted again
  site.mob_ids = site.mob_ids.filter((mob_id) => !!state.mobs[mob_id]);
  if (site.mob_ids.length + site.slain >= total) {
    return;
  }
  postMissingGuards(opts, site, definition, sampleGroundHeight());
}

/**
 * Man the structures players are approaching. Every
 * `STRUCTURE_GARRISON_CHECK_INTERVAL_SECONDS` the world asks its terrain
 * generator which structures stand near each living player (the plans are
 * a pure function of the world's seed, so nothing is read back from the
 * chunk's blocks) and, for each one inside its trigger radius, posts the
 * guards it is missing: the full garrison on the first visit, whatever
 * despawned while nobody was around on later ones, nothing while the
 * garrison stands. Once every guard has been slain the site stays empty
 * for the structure's `respawn_seconds`; then a returning player finds a
 * fresh garrison. Garrisons ignore the world's ambient mob cap (a camp is
 * always defended) though they count towards it. Guards are monsters: a
 * world whose mob spawning setting keeps them out (`peaceful`, `no-mobs`)
 * posts nobody.
 */
export function spawnStructureGarrisonsIfDue(opts: ICombatSimulationOpts): void {
  const { state, config, livingPlayers } = opts;
  if (
    !isMobTemperamentAllowed(state.mob_spawning, "hostile") ||
    livingPlayers.length === 0
  ) {
    delete state.next_structure_garrison_check_tick;
    return;
  }
  const server_tick: number = state.server_tick;
  const interval: number = secondsToTicks(
    STRUCTURE_GARRISON_CHECK_INTERVAL_SECONDS,
    config.tickrate,
  );
  if (typeof state.next_structure_garrison_check_tick !== "number") {
    state.next_structure_garrison_check_tick = server_tick + interval;
    return;
  }
  if (server_tick < state.next_structure_garrison_check_tick) {
    return;
  }
  state.next_structure_garrison_check_tick = server_tick + interval;

  const generator_id = state.terrain_generator ?? config.default_terrain_generator;
  const generator: IChunkTerrainGenerator = resolveTerrainGenerator(
    isKnownTerrainGeneratorId(generator_id) ? generator_id : undefined,
  );
  if (!generator.planChunkStructures) {
    return;
  }
  const context: IGenerateChunkTerrainContext = {
    config,
    seed: hashStringToSeed(state.world),
    isTerrainIdTaken: (terrain_id: string) => !!state.terrain.terrains[terrain_id],
  };
  let sampler: TGroundHeightSampler | null = null;
  const sampleGroundHeight = (): TGroundHeightSampler =>
    (sampler ??= groundSamplerForGameState(state, config.chunk_size));
  const reach: number = widestTriggerRadius();
  const visited = new Set<string>();
  for (const uid of livingPlayers) {
    const movement = state.player_positions[uid];
    if (!movement) {
      continue;
    }
    for (const plan of listStructuresNear(generator, context, movement.position, reach)) {
      const key = structureSiteKey(plan);
      if (visited.has(key)) {
        continue;
      }
      visited.add(key);
      const definition = getStructureDefinition(plan.structure_id);
      if (structureGarrisonSize(definition) === 0) {
        continue; // abandoned: nobody to post (an abandoned castle)
      }
      if (isStructureTriggered(opts, plan, definition)) {
        manStructure(opts, plan, definition, sampleGroundHeight);
      }
    }
  }
}

export default spawnStructureGarrisonsIfDue;
