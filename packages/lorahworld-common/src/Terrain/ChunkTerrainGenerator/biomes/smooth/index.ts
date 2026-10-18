// The biome_v2 generator: biome_v1's climates, biomes and everything that
// grows or is built on them, on smooth heightfield ground with water in its
// hollows. See the `terrain` skill.
export * from "./constants";
export {
  continuousElevationLevel,
  broadGroundHeight,
  naturalGroundHeight,
} from "./natural-height";
export { hilliness, hillRelief, hillHeight } from "./hills";
export {
  distanceFromSpawnPlaza,
  spawnPlazaHeight,
  spawnPlazaWeight,
  startingLandWeight,
  unbuiltGroundHeight,
} from "./unbuilt-ground";
export { chunkUnbuiltGroundExtent, smoothBiomeStructureGround } from "./structure-ground";
export type { IGroundExtent } from "./structure-ground";
export { clearingLevelWeight, fixedStructuresAround } from "./levelled-clearings";
export { castleHillScale, castlesAround } from "./castle-hills";
export {
  describeSmoothBiomeChunkTile,
  isSmoothBiomeWaterFrozen,
  smoothBiomeSurfaceType,
} from "./chunk-tile";
export { smoothBiomeChunkGround } from "./chunk-ground";
export { smoothChunkBiome } from "./biome";
export { SmoothBiomesTerrainGenerator } from "./generator";
