import {
  BIOMES_TERRAIN_GENERATOR_ID,
  SMOOTH_BIOMES_TERRAIN_GENERATOR_ID,
  DEFAULT_TERRAIN_GENERATOR_ID,
  FLAT_TERRAIN_GENERATOR_ID,
  HILLS_TERRAIN_GENERATOR_ID,
  MAX_LAND_HEIGHT_LEVEL,
  OCEAN_HEIGHT_LEVEL,
  SPAWN_PLAZA_CHUNK_RADIUS,
  STONE_MIN_HEIGHT_LEVEL,
  type IChunkTerrainGenerator,
} from "@lorahworld/common/ChunkTerrainGenerator";
import type { TerrainGeneratorId } from "@lorahworld/common/Terrain/TerrainGeneratorId";
import {
  biomeClimateWikiStats,
  biomeGrowthWikiStats,
  smoothBiomeGroundWikiStats,
  terracedBiomeGroundWikiStats,
} from "./biome-generator-wiki-stats";
import {
  isTestWorldTerrainGeneratorId,
  resolveTestWorldForTerrainGenerator,
  type ITestWorldDefinition,
} from "@lorahworld/common/TestWorlds";
import type { WikiStat } from "./wiki-stat-list";
import { getAtmosphereTypeDefinition } from "@lorahworld/common/Atmosphere";
import { getMobSpawningLabel } from "@/lib/mob-spawning-labels";

/** Whether new worlds are created with this generator. */
export function isDefaultTerrainGenerator(
  generator: IChunkTerrainGenerator,
): boolean {
  return generator.id === DEFAULT_TERRAIN_GENERATOR_ID;
}

/**
 * Whether this generator is one of the hardcoded test world fixtures (see
 * @lorahworld/common/TestWorlds) rather than a generator players' worlds are
 * created with. The wiki tags these so they are clearly differentiated.
 */
export function isTestWorldFixtureGenerator(
  generator: IChunkTerrainGenerator,
): boolean {
  return isTestWorldTerrainGeneratorId(generator.id);
}

/** Both noise generators keep the same flat area around the world origin. */
function spawnPlazaStat(): WikiStat {
  return {
    label: "Spawn plaza radius",
    value: `${SPAWN_PLAZA_CHUNK_RADIUS} chunks`,
    hint: "Chunks this close to the origin stay flat grass, so fresh spawns land on level ground — in the biome worlds, the spawn town's",
  };
}

/**
 * The stats a test world fixture generator documents itself with. Derived
 * from the test world registry entry rather than a per-generator switch, so
 * adding a test world documents its generator for free.
 */
function testWorldFixtureStats(world: ITestWorldDefinition): WikiStat[] {
  return [
    {
      label: "Serves test world",
      value: world.world_id,
      hint:
        `Hand-authored e2e fixture — boot a server into it with DEFAULT_WORLD_ID="${world.world_id}", or create a copy from the admin worlds page`,
    },
    {
      label: "Mob spawning",
      value: getMobSpawningLabel(world.mob_spawning).label,
      hint:
        world.mob_spawning === "no-mobs"
          ? "No mob ever spawns, animals included, so nothing can wander into a non-combat test"
          : getMobSpawningLabel(world.mob_spawning).description,
    },
    {
      label: "Mob despawning",
      value: world.mob_despawning === "never" ? "Never" : "Distant",
      hint:
        world.mob_despawning === "never"
          ? "Hand-placed mobs stay where a test left them, however far its player walks"
          : "Mobs left far from every player for a while are removed",
    },
    {
      label: "Inventory on death",
      value:
        world.inventory_on_death === "drop_all"
          ? "Drop all"
          : world.inventory_on_death === "keep_equipment"
            ? "Keep equipment"
            : "Keep all",
      hint:
        world.inventory_on_death === "keep_all"
          ? "A killed test player respawns with everything, so nothing litters the fixture"
          : world.inventory_on_death === "drop_all"
            ? "A killed player's whole inventory spills out where they fell"
            : "Resources spill out on death; weapons, tools and spell foci stay",
    },
    {
      label: "Dungeon rifts",
      value: world.dungeon_portals === "enabled" ? "Open" : "Never",
      hint:
        world.dungeon_portals === "enabled"
          ? "Rifts to dungeons tear open near players now and then"
          : "No rift ever opens, so nothing appears in the fixture's laid-out scene",
    },
    {
      label: "Building",
      value: world.building === "enabled" ? "Allowed" : "Off",
      hint:
        world.building === "enabled"
          ? "Players place and break blocks, till and sow"
          : "Nobody places or breaks blocks, tills or sows",
    },
    {
      label: "PvP",
      value: world.pvp === "enabled" ? "On" : "Off",
      hint:
        world.pvp === "enabled"
          ? "Players' strikes, arrows and spells wound each other"
          : "Players never hurt each other; monsters still do",
    },
    {
      label: "Movement friction",
      value: `${world.movement_friction.ground_friction} ground / ${world.movement_friction.air_friction} air`,
      hint: "Per-second friction on players' horizontal velocity on the ground and in the air (0 = frictionless); the world's setting, so tests walking exact coordinates keep the shipped feel",
    },
    {
      label: "Atmosphere",
      value: getAtmosphereTypeDefinition(world.atmosphere).display_name,
      hint: getAtmosphereTypeDefinition(world.atmosphere).description,
    },
    {
      label: "Determinism",
      value: "Seed-independent",
      hint: "Lays out the exact same scene whatever the world id, so tests can assert on exact coordinates",
    },
  ];
}

/**
 * The stats the wiki shows for a terrain generator: the per-generator tuning
 * constants the generator itself is built from, plus whether generating a
 * chunk also decorates it with voxel blocks. Test world fixture generators
 * document the fixture instead (the test world they serve, its mob spawning
 * setting, and their seed independence).
 */
export function buildTerrainGeneratorWikiStats(
  generator: IChunkTerrainGenerator,
): WikiStat[] {
  const stats: WikiStat[] = [];

  const testWorld: ITestWorldDefinition | null =
    resolveTestWorldForTerrainGenerator(generator.id);
  if (testWorld) {
    stats.push(...testWorldFixtureStats(testWorld));
  }

  switch (generator.id) {
    case FLAT_TERRAIN_GENERATOR_ID:
      stats.push(
        { label: "Surface", value: "One flat plane at height 0" },
        {
          label: "Materials",
          value: "Grass and ocean",
          hint: "Grass north of the world origin, ocean south of it",
        },
      );
      break;
    case HILLS_TERRAIN_GENERATOR_ID:
      stats.push(
        {
          label: "Height levels",
          value: `${OCEAN_HEIGHT_LEVEL} to ${MAX_LAND_HEIGHT_LEVEL}`,
          hint: "Chunk plateaus joined by ramps, with cliff faces sealing every sheer drop",
        },
        {
          label: "Ocean level",
          value: String(OCEAN_HEIGHT_LEVEL),
          hint: "All water is flat, one level below the lowest land",
        },
        {
          label: "Bare stone from level",
          value: String(STONE_MIN_HEIGHT_LEVEL),
          hint: "Land this high up is rock instead of grass",
        },
        spawnPlazaStat(),
      );
      break;
    case BIOMES_TERRAIN_GENERATOR_ID:
      stats.push(
        ...biomeClimateWikiStats(),
        ...terracedBiomeGroundWikiStats(),
        ...biomeGrowthWikiStats(),
        spawnPlazaStat(),
      );
      break;
    case SMOOTH_BIOMES_TERRAIN_GENERATOR_ID:
      stats.push(
        ...smoothBiomeGroundWikiStats(),
        ...biomeClimateWikiStats(),
        ...biomeGrowthWikiStats(),
        {
          ...spawnPlazaStat(),
          hint: "Chunks this close to the origin stay flat grass at the height of the land around them (never below the sea), blending into it, so fresh spawns land on level, dry ground: the spawn town's square, the town following the land from there",
        },
      );
      break;
  }

  stats.push({
    label: "Voxel decorations",
    value: generator.generateChunkBlocks ? "Yes" : "None",
    hint: generator.generateChunkBlocks
      ? "Generated chunks come with voxel blocks (trees and cactus columns, boulders, grass tufts, flowers in patches of one kind, ferns, mushrooms, stones, bushes, berry bushes, dead bushes and pumpkins), breakable like player-placed ones"
      : "Generated chunks contain terrain only",
  });

  return stats;
}

/** Anchor id for a generator's entry, so other pages can link straight to it. */
export function terrainGeneratorWikiAnchorId(id: TerrainGeneratorId): string {
  return `terrain-generator-${id}`;
}
