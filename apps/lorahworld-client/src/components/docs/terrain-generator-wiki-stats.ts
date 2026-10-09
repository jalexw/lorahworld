import {
  BEACH_MAX_HEIGHT_LEVEL,
  BIOME_IDS,
  BIOME_DEFINITIONS,
  BIOMES_MAX_LAND_HEIGHT_LEVEL,
  CHERRY_GROVE_MAX_SPOOKINESS,
  COLD_MAX_TEMPERATURE,
  AUTUMN_FOREST_MIN_TEMPERATURE,
  DEAD_FOREST_MIN_SPOOKINESS,
  DESERT_MAX_MOISTURE,
  FOREST_MIN_MOISTURE,
  HOT_MIN_TEMPERATURE,
  listBiomeDefinitions,
  TEMPERATURE_LAPSE_PER_LEVEL,
  TREE_KIND_DEFINITIONS,
  TREE_KINDS,
  listTreeVariants,
  treeKindTrunkHeightRange,
  BOULDER_KINDS,
  BOULDER_KIND_DEFINITIONS,
  listBiomesWithBoulderKind,
  listBiomesGrowingFlower,
  FLOWER_PATCH_RADIUS,
  BIOMES_OCEAN_HEIGHT_LEVEL,
  BIOMES_TERRAIN_GENERATOR_ID,
  ELEVATION_NOISE_OCTAVES,
  MOISTURE_NOISE_OCTAVES,
  SPOOKINESS_NOISE_OCTAVES,
  TEMPERATURE_NOISE_OCTAVES,
  DEFAULT_TERRAIN_GENERATOR_ID,
  FLAT_TERRAIN_GENERATOR_ID,
  HILLS_TERRAIN_GENERATOR_ID,
  MAX_LAND_HEIGHT_LEVEL,
  MOUNTAINS_MIN_HEIGHT_LEVEL,
  OCEAN_HEIGHT_LEVEL,
  SPAWN_PLAZA_CHUNK_RADIUS,
  STONE_MIN_HEIGHT_LEVEL,
  type IChunkTerrainGenerator,
  type INoiseOctave,
} from "@lorahworld/common/ChunkTerrainGenerator";
import type { TerrainGeneratorId } from "@lorahworld/common/Terrain/TerrainGeneratorId";
import { FLOWER_BLOCK_TYPES, getBlockTypeDefinition } from "@lorahworld/common/Blocks";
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

/** "36 / 12 chunks": the periods of a noise field's octaves, largest first. */
function noisePeriods(octaves: readonly INoiseOctave[]): string {
  return `${octaves.map((octave) => octave.period).join(" / ")} chunks`;
}

/** Both noise generators keep the same flat area around the world origin. */
function spawnPlazaStat(): WikiStat {
  return {
    label: "Spawn plaza radius",
    value: `${SPAWN_PLAZA_CHUNK_RADIUS} chunk${SPAWN_PLAZA_CHUNK_RADIUS === 1 ? "" : "s"}`,
    hint: "Chunks this close to the origin stay flat grass at level 0, so fresh spawns land on level ground",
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
        {
          label: "Biomes",
          value: String(BIOME_IDS.length),
          hint: listBiomeDefinitions()
            .map((biome) => biome.display_name)
            .join(", "),
        },
        {
          label: "Noise periods",
          value: `Elevation ${noisePeriods(ELEVATION_NOISE_OCTAVES)}`,
          hint:
            "Largest octave first; the wider the periods, the larger every ocean, mountain range and biome region — " +
            `moisture ${noisePeriods(MOISTURE_NOISE_OCTAVES)}, ` +
            `temperature ${noisePeriods(TEMPERATURE_NOISE_OCTAVES)}, ` +
            `spookiness ${noisePeriods(SPOOKINESS_NOISE_OCTAVES)}`,
        },
        {
          label: "Climates",
          value: "Cold, temperate, hot",
          hint:
            `A seeded temperature field: below ${COLD_MAX_TEMPERATURE} is cold (snow, ice, tundra, taiga), ` +
            `${HOT_MIN_TEMPERATURE} and above is hot (desert, savanna, jungle), between is temperate (plains, forest, desert)`,
        },
        {
          label: "Autumn forests from",
          value: String(AUTUMN_FOREST_MIN_TEMPERATURE),
          hint:
            `The mild fringe of the cold climate: land between ${AUTUMN_FOREST_MIN_TEMPERATURE} and ${COLD_MAX_TEMPERATURE} ` +
            "that is not dry has turned rather than frozen — autumn forest of maples and aspens, pumpkins and wild turkeys",
        },
        {
          label: "Moisture",
          value: "Dry, moderate, wet",
          hint:
            `A second field: below ${DESERT_MAX_MOISTURE} is dry (desert or tundra), ` +
            `${FOREST_MIN_MOISTURE} and above is wet (forest, jungle or taiga), between is plains, savanna or tundra`,
        },
        {
          label: "Spookiness",
          value: "Serene, ordinary, spooky",
          hint:
            `A fourth field over temperate land: below ${CHERRY_GROVE_MAX_SPOOKINESS} is serene (cherry groves, unless dry), ` +
            `${DEAD_FOREST_MIN_SPOOKINESS} and above is spooky (dead forest), between is the ordinary plains, forest and desert`,
        },
        {
          label: "Cooling per level",
          value: String(TEMPERATURE_LAPSE_PER_LEVEL),
          hint: "Temperature lost for every height level above sea level, so high plateaus turn to tundra and peaks to snow",
        },
        {
          label: "Height levels",
          value: `${BIOMES_OCEAN_HEIGHT_LEVEL} to ${BIOMES_MAX_LAND_HEIGHT_LEVEL}`,
          hint: "Chunk plateaus joined by ramps; cliffs are layered, a band of topsoil over stone",
        },
        {
          label: "Mountains from level",
          value: String(MOUNTAINS_MIN_HEIGHT_LEVEL),
          hint: "Land this high up is bare stone — or snow-capped in a cold climate",
        },
        {
          label: "Shores up to level",
          value: String(BEACH_MAX_HEIGHT_LEVEL),
          hint: "Low land bordering the ocean turns to a sandy beach, or a gravel shore in the cold",
        },
        {
          label: "Tree kinds",
          value: String(TREE_KINDS.length),
          hint: TREE_KINDS.map(
            (kind) =>
              `${TREE_KIND_DEFINITIONS[kind].display_name} (${treeKindTrunkHeightRange(kind).join("-")} tall)`,
          ).join(", "),
        },
        {
          label: "Tree shapes",
          value: String(listTreeVariants().length),
          hint:
            "Each tree rolls one of its kind's shapes, and the procedural ones (every shape but the classics) roll their crowns, stems and roots from the tree's own seed — " +
            listTreeVariants()
              .map(({ variant }) => variant.display_name)
              .join(", "),
        },
        {
          label: "Boulders",
          value: String(BOULDER_KINDS.length),
          hint: BOULDER_KINDS.map(
            (kind) =>
              `${BOULDER_KIND_DEFINITIONS[kind].display_name} (${listBiomesWithBoulderKind(kind)
                .map((biome) => BIOME_DEFINITIONS[biome].display_name)
                .join(", ")})`,
          ).join("; "),
        },
        {
          label: "Flowers",
          value: String(FLOWER_BLOCK_TYPES.length),
          hint:
            `Grown in patches of one kind, clumped within ${FLOWER_PATCH_RADIUS} blocks of the patch's heart — ` +
            FLOWER_BLOCK_TYPES.filter((flower) => listBiomesGrowingFlower(flower).length > 0)
              .map(
                (flower) =>
                  `${getBlockTypeDefinition(flower).display_name} (${listBiomesGrowingFlower(flower)
                    .map((biome) => BIOME_DEFINITIONS[biome].display_name)
                    .join(", ")})`,
              )
              .join("; "),
        },
        spawnPlazaStat(),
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
