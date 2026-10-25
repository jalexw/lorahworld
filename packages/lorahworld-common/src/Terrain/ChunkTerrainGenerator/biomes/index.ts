// The biome terrain generators — biome_v1 (terraced) and biome_v2 (smooth,
// in ./smooth/) — split into their climate fields, biome registry, surface
// geometry, the grounds things stand on, tree shapes and planners,
// boulders, ground decorations and the generator entries. See the `terrain`
// skill for the overview.

export {
  BIOMES_TERRAIN_GENERATOR_ID,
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
  AUTUMN_FOREST_MIN_TEMPERATURE,
  TEMPERATURE_LAPSE_PER_LEVEL,
  BIOME_NOISE_SCALE,
  ELEVATION_NOISE_OCTAVES,
  MOISTURE_NOISE_OCTAVES,
  TEMPERATURE_NOISE_OCTAVES,
  SPOOKINESS_NOISE_OCTAVES,
  STRUCTURE_SEED_OFFSET,
  STRUCTURE_MIN_CHUNK_DISTANCE,
  STRUCTURE_PRIORITY_SEED_OFFSET,
  BEE_HIVE_SEED_OFFSET,
  BIRD_NEST_SEED_OFFSET,
} from "./constants";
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
  isAutumnalTemperature,
  moistureBandForMoisture,
  spookinessBandForSpookiness,
  chunkBiome,
  chunkLandBiome,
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
export type {
  BiomeId,
  IBiomeDefinition,
  IBiomeTreeRoll,
  IBiomeTreeKindWeight,
} from "./biome-registry";
export { describeBiomeChunkSurface } from "./surface";
export {
  TREE_KINDS,
  TREE_KIND_DEFINITIONS,
  TREE_CHUNK_EDGE_MARGIN,
  TREE_MAX_REACH,
  getTreeKindDefinition,
  getTreeVariant,
  listTreeVariants,
  treeKindTrunkHeightRange,
  treeShapeReach,
  treeVariantReach,
  treeVariantEdgeMargin,
  treeCells,
  treeBlocks,
} from "./tree-shapes";
export type {
  TreeKind,
  TreeForm,
  TreeShape,
  ITreeKindDefinition,
  ITreeVariant,
  ICanopyLayer,
  ITreePlan,
  ITreeCell,
  TreePart,
} from "./tree-shapes";
export { planChunkTrees, treeCountForChunk, treeCountForRoll } from "./trees";
export { planTreeBeeHive, BEE_HIVE_MIN_HEIGHT } from "./bee-hives";
export { planTreeBirdNest, BIRD_NEST_MIN_HEIGHT } from "./bird-nests";
export {
  planChunkDecorations,
  BIOME_DECORATION_COUNTS,
  DECORATION_ORDER,
  DECORATION_SALT_INDEX,
} from "./decorations";
export type {
  DecorationBlockType,
  ScatteredDecorationBlockType,
  IDecorationPlan,
} from "./decorations";
export {
  BIOME_FLOWER_PATCHES,
  FLOWER_PATCH_RADIUS,
  listBiomesGrowingFlower,
} from "./flower-patches";
export type { IFlowerPatchRoll, IWeightedFlower } from "./flower-patches";
export { planFlowerPatches } from "./flower-patch-plan";
export type { IFlowerPatchPlan } from "./flower-patch-plan";
export {
  BOULDER_KINDS,
  BOULDER_KIND_DEFINITIONS,
  BIOME_BOULDER_ROLLS,
  listBiomesWithBoulderKind,
} from "./boulder-kinds";
export type {
  BoulderKind,
  IBoulderKindDefinition,
  IBoulderAccent,
  IBiomeBoulderRoll,
} from "./boulder-kinds";
export {
  BOULDER_MAX_RADIUS,
  BOULDER_MIN_HEIGHT,
  boulderCells,
  boulderBlocks,
} from "./boulder-shape";
export type { IBoulderPlan, IBoulderCell } from "./boulder-shape";
export { planChunkBoulders, boulderCountForRoll } from "./boulders";
export {
  planChunkStructures,
  planStructuresOverlappingChunk,
  structureSpanChunks,
  chunkStructureCandidate,
  chunkDistanceFromSpawn,
  chunkStructurePriority,
  outranksNearbyStructureCandidates,
  structureForRoll,
  listBiomesBuildingStructure,
  BIOME_STRUCTURE_CHANCES,
  MAX_BIOME_STRUCTURE_CHANCE,
  STRUCTURE_ORDER,
} from "./structures";
export type { StructureChances, TIsStructureCandidate } from "./structures";
export { biomeCastleSiteGround, planBiomeCastleSite } from "./castle-sites";
export {
  terracedBiomeChunkGround,
  terracedBiomeStructureGround,
} from "./chunk-ground";
export type {
  IBiomeChunkGround,
  IBiomeStructureGround,
  TBiomeChunkGround,
} from "./chunk-ground";
export { generateBiomeChunkBlocks } from "./chunk-blocks";
export type { IBiomeChunkGrounds } from "./chunk-blocks";
export * from "./smooth";
export type * from "./smooth";
export { BiomesTerrainGenerator, default } from "./generator";
