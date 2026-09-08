export type {
  IChunkTerrainGenerator,
  IGenerateChunkTerrainContext,
} from "./IChunkTerrainGenerator";
export {
  DEFAULT_TERRAIN_GENERATOR_ID,
  isKnownTerrainGeneratorId,
  listTerrainGeneratorIds,
  listTerrainGenerators,
  resolveTerrainGenerator,
} from "./registry";
export {
  FlatTerrainGenerator,
  FLAT_TERRAIN_GENERATOR_ID,
} from "./flat-terrain-generator";
export {
  HillsTerrainGenerator,
  HILLS_TERRAIN_GENERATOR_ID,
  OCEAN_HEIGHT_LEVEL,
  MAX_LAND_HEIGHT_LEVEL,
  STONE_MIN_HEIGHT_LEVEL,
  SPAWN_PLAZA_CHUNK_RADIUS,
  chunkHeightLevel,
  describeChunkSurface,
} from "./hills-terrain-generator";
export {
  BiomesTerrainGenerator,
  BIOMES_TERRAIN_GENERATOR_ID,
  BIOME_IDS,
  MOUNTAINS_MIN_HEIGHT_LEVEL,
  BEACH_MAX_HEIGHT_LEVEL,
  // The biomes generator's height range clashes by name with the hills
  // generator's (exported above), so it is re-exported under aliased names.
  OCEAN_HEIGHT_LEVEL as BIOMES_OCEAN_HEIGHT_LEVEL,
  MAX_LAND_HEIGHT_LEVEL as BIOMES_MAX_LAND_HEIGHT_LEVEL,
  biomeChunkHeightLevel,
  chunkMoisture,
  chunkBiome,
  biomeSurfaceTerrainType,
  biomeTopsoilTerrainType,
  describeBiomeChunkSurface,
  planChunkTrees,
  treeBlocks,
  planChunkDecorations,
  BIOME_DECORATION_COUNTS,
  DECORATION_ORDER,
} from "./biomes-terrain-generator";
export type {
  BiomeId,
  DecorationBlockType,
  IDecorationPlan,
} from "./biomes-terrain-generator";
export {
  chunkBorderSegment,
  cliffGapFaceForBorder,
  layeredCliffFacesForGap,
  neighbourChunkCoords,
} from "./chunk-border-helpers";
export type { IChunkBorderSegment } from "./chunk-border-helpers";
export {
  hashStringToSeed,
  hashLatticePoint,
  valueNoise2d,
  fractalValueNoise2d,
} from "./noise";
export type { INoiseOctave } from "./noise";
export { default as generateUniqueTerrainId } from "./generateUniqueTerrainId";
