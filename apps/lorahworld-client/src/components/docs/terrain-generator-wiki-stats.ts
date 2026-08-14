import {
  BEACH_MAX_HEIGHT_LEVEL,
  BIOME_IDS,
  BIOMES_MAX_LAND_HEIGHT_LEVEL,
  BIOMES_OCEAN_HEIGHT_LEVEL,
  BIOMES_TERRAIN_GENERATOR_ID,
  DEFAULT_TERRAIN_GENERATOR_ID,
  FLAT_TERRAIN_GENERATOR_ID,
  HILLS_TERRAIN_GENERATOR_ID,
  MAX_LAND_HEIGHT_LEVEL,
  MOUNTAINS_MIN_HEIGHT_LEVEL,
  OCEAN_HEIGHT_LEVEL,
  SPAWN_PLAZA_CHUNK_RADIUS,
  STONE_MIN_HEIGHT_LEVEL,
  type IChunkTerrainGenerator,
} from "@lorahworld/common/ChunkTerrainGenerator";
import type { TerrainGeneratorId } from "@lorahworld/common/Terrain/TerrainGeneratorId";
import type { WikiStat } from "./wiki-stat-list";

/** Whether new worlds are created with this generator. */
export function isDefaultTerrainGenerator(
  generator: IChunkTerrainGenerator,
): boolean {
  return generator.id === DEFAULT_TERRAIN_GENERATOR_ID;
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
 * The stats the wiki shows for a terrain generator: the per-generator tuning
 * constants the generator itself is built from, plus whether generating a
 * chunk also decorates it with voxel blocks.
 */
export function buildTerrainGeneratorWikiStats(
  generator: IChunkTerrainGenerator,
): WikiStat[] {
  const stats: WikiStat[] = [];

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
          hint: BIOME_IDS.join(", "),
        },
        {
          label: "Height levels",
          value: `${BIOMES_OCEAN_HEIGHT_LEVEL} to ${BIOMES_MAX_LAND_HEIGHT_LEVEL}`,
          hint: "Chunk plateaus joined by ramps; cliffs are layered, a band of topsoil over stone",
        },
        {
          label: "Mountains from level",
          value: String(MOUNTAINS_MIN_HEIGHT_LEVEL),
          hint: "Land this high up is the bare-stone mountains biome",
        },
        {
          label: "Beaches up to level",
          value: String(BEACH_MAX_HEIGHT_LEVEL),
          hint: "Low land bordering the ocean turns to sand",
        },
        spawnPlazaStat(),
      );
      break;
  }

  stats.push({
    label: "Voxel decorations",
    value: generator.generateChunkBlocks ? "Yes" : "None",
    hint: generator.generateChunkBlocks
      ? "Generated chunks come with voxel blocks (e.g. trees), breakable like player-placed ones"
      : "Generated chunks contain terrain only",
  });

  return stats;
}

/** Anchor id for a generator's entry, so other pages can link straight to it. */
export function terrainGeneratorWikiAnchorId(id: TerrainGeneratorId): string {
  return `terrain-generator-${id}`;
}
