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
  BIOME_DEFINITIONS,
  getBiomeDefinition,
  listBiomeDefinitions,
  MOUNTAINS_MIN_HEIGHT_LEVEL,
  BEACH_MAX_HEIGHT_LEVEL,
  CHERRY_GROVE_MAX_SPOOKINESS,
  DEAD_FOREST_MIN_SPOOKINESS,
  DESERT_MAX_MOISTURE,
  FOREST_MIN_MOISTURE,
  COLD_MAX_TEMPERATURE,
  HOT_MIN_TEMPERATURE,
  TEMPERATURE_LAPSE_PER_LEVEL,
  BIOME_NOISE_SCALE,
  ELEVATION_NOISE_OCTAVES,
  MOISTURE_NOISE_OCTAVES,
  TEMPERATURE_NOISE_OCTAVES,
  SPOOKINESS_NOISE_OCTAVES,
  // The biomes generator's height range clashes by name with the hills
  // generator's (exported above), so it is re-exported under aliased names.
  OCEAN_HEIGHT_LEVEL as BIOMES_OCEAN_HEIGHT_LEVEL,
  MAX_LAND_HEIGHT_LEVEL as BIOMES_MAX_LAND_HEIGHT_LEVEL,
  biomeChunkHeightLevel,
  chunkMoisture,
  chunkSeaLevelTemperature,
  chunkTemperature,
  chunkSpookiness,
  chunkClimateBand,
  chunkSpookinessBand,
  climateBandForTemperature,
  moistureBandForMoisture,
  spookinessBandForSpookiness,
  CLIMATE_BANDS,
  MOISTURE_BANDS,
  SPOOKINESS_BANDS,
  CLIMATE_LAND_BIOMES,
  chunkBiome,
  biomeSurfaceTerrainType,
  biomeTopsoilTerrainType,
  describeBiomeChunkSurface,
  TREE_KINDS,
  TREE_KIND_DEFINITIONS,
  TREE_CHUNK_EDGE_MARGIN,
  getTreeKindDefinition,
  planChunkTrees,
  treeCountForRoll,
  treeBlocks,
  planChunkDecorations,
  BIOME_DECORATION_COUNTS,
  DECORATION_ORDER,
} from "./biomes";
export type {
  BiomeId,
  IBiomeDefinition,
  IBiomeTreeRoll,
  ClimateBand,
  MoistureBand,
  SpookinessBand,
  TreeKind,
  ITreeKindDefinition,
  ICanopyLayer,
  ITreePlan,
  DecorationBlockType,
  IDecorationPlan,
} from "./biomes";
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
