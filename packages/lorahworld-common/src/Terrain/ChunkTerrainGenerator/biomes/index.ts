// The biome_v1 and biome_v2 terrain generators (one biome world at two
// noise scales), split into the noise tunings, climate fields, biome
// registry, surface geometry, tree shapes and planners, ground decorations
// and the generator factory. See the `terrain` skill for the overview.

export {
  BIOMES_TERRAIN_GENERATOR_ID,
  BIOMES_V2_TERRAIN_GENERATOR_ID,
  OCEAN_HEIGHT_LEVEL,
  MAX_LAND_HEIGHT_LEVEL,
  MOUNTAINS_MIN_HEIGHT_LEVEL,
  BEACH_MAX_HEIGHT_LEVEL,
  CHERRY_GROVE_MAX_SPOOKINESS,
  DEAD_FOREST_MIN_SPOOKINESS,
  DESERT_MAX_MOISTURE,
  FOREST_MIN_MOISTURE,
  COLD_MAX_TEMPERATURE,
  HOT_MIN_TEMPERATURE,
  TEMPERATURE_LAPSE_PER_LEVEL,
} from "./constants";
export {
  BIOME_V1_NOISE_TUNING,
  BIOME_V2_NOISE_TUNING,
  BIOME_V2_NOISE_SCALE,
  scaleNoiseOctaves,
  scaleBiomeNoiseTuning,
} from "./noise-tuning";
export type { IBiomeNoiseTuning } from "./noise-tuning";
export {
  biomeChunkHeightLevel,
  chunkMoisture,
  chunkSeaLevelTemperature,
  chunkTemperature,
  chunkSpookiness,
} from "./noise-fields";
export {
  chunkClimateBand,
  chunkSpookinessBand,
  climateBandForTemperature,
  moistureBandForMoisture,
  spookinessBandForSpookiness,
  chunkBiome,
  CLIMATE_BANDS,
  MOISTURE_BANDS,
  SPOOKINESS_BANDS,
  CLIMATE_LAND_BIOMES,
} from "./climate";
export type { ClimateBand, MoistureBand, SpookinessBand } from "./climate";
export {
  BIOME_IDS,
  BIOME_DEFINITIONS,
  getBiomeDefinition,
  listBiomeDefinitions,
  biomeSurfaceTerrainType,
  biomeTopsoilTerrainType,
} from "./biome-registry";
export type { BiomeId, IBiomeDefinition, IBiomeTreeRoll } from "./biome-registry";
export { describeBiomeChunkSurface } from "./surface";
export {
  TREE_KINDS,
  TREE_KIND_DEFINITIONS,
  TREE_CHUNK_EDGE_MARGIN,
  getTreeKindDefinition,
  treeBlocks,
} from "./tree-shapes";
export type { TreeKind, ITreeKindDefinition, ICanopyLayer, ITreePlan } from "./tree-shapes";
export { planChunkTrees, treeCountForChunk, treeCountForRoll } from "./trees";
export {
  planChunkDecorations,
  BIOME_DECORATION_COUNTS,
  DECORATION_ORDER,
} from "./decorations";
export type { DecorationBlockType, IDecorationPlan } from "./decorations";
export { createBiomesTerrainGenerator } from "./generator";
export type { IBiomeGeneratorVariant } from "./generator";
export {
  BiomesTerrainGenerator,
  BiomesV2TerrainGenerator,
  BIOME_GENERATOR_VARIANTS,
  BIOME_V1_GENERATOR_VARIANT,
  BIOME_V2_GENERATOR_VARIANT,
  biomeNoiseTuningForGenerator,
  default,
} from "./generators";
