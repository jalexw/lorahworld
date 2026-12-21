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
export { villagesAround, villageLevelWeight, levelVillages } from "./village-levelling";
export { villageHillScale } from "./village-hills";
export { smoothSpawnTownGround, smoothVillageLand } from "./village-land";
export { withVillageSurfaces } from "./village-surfaces";
export { describeSmoothBiomeChunkTile } from "./chunk-tile";
export { smoothBiomeChunkGround } from "./chunk-ground";
export { isSmoothBiomeWaterFrozen, smoothBiomeSurfaceType, smoothChunkBiome } from "./biome";
export {
  smoothBiomeColumnFrozen,
  smoothBiomeColumnMix,
  smoothBiomeColumnSurface,
} from "./biome-blend";
export type { ISmoothBiomeColumnMix } from "./biome-blend";
export { SmoothBiomesTerrainGenerator } from "./generator";
