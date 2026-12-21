// Villages — the villages the world generator lays out (see `@/Structures`'
// `village` and `town`): their specs, the layout rolled from a site's seed
// (square, roads, buildings from the map editor's prefabs, lamp posts and
// the villagers who give quests), the site a village stands on and the
// ground it levels, and its blocks.

export type { IVillageSpec, IVillageBuildingWeight, IVillageResidentSpec } from "./VillageSpec";
export type { IVillageRect } from "./village-rect";
export { rectContainsCell, rectsOverlap, growRect, translateRect } from "./village-rect";
export {
  villageBuildingRect,
  villageFrontDirection,
  villageBuildingFrontPost,
  type IVillageBuilding,
} from "./village-building";
export { villageRoadDirections, type TVillageRoadDirection } from "./village-frontages";
export {
  planVillageLayout,
  rollVillageLayout,
  type IVillageLayout,
  type IVillageRoad,
  type IVillageResidentPost,
} from "./village-layout";
export {
  VILLAGE_CLEARING_MARGIN,
  villageSiteSeed,
  villagePlanLayout,
  villageSiteFootprint,
  villageMaxReach,
  villageSiteSpanChunks,
  planVillageSite,
  planSpawnTown,
} from "./village-site";
export type { IVillageGroundSketch } from "./village-ground-sketch";
export { villageElevation, type IVillageElevation } from "./village-elevation";
export { VILLAGE_PAD_MARGIN, villageLayoutPads, type IVillagePad } from "./village-pads";
export { villageBlocks, villageBlocksInChunk } from "./village-blocks";
export { isCellInVillageFootprint, villageSurfaceAt, isCellKeptBareByVillage } from "./village-ground";
export { villageResidentNpcId, villageResidentNpcs, villageCentrepieceCells } from "./village-residents";
export {
  VILLAGE_SKETCH_STEP,
  sketchVillageGround,
  villageSketchHeightAt,
  villageSketchRelief,
  type IVillageSketchRelief,
} from "./village-ground-sketch";
export {
  VILLAGE_GROUND_MAX_SLOPE,
  cellRectGap,
  levelVillagePads,
  type IVillageLevelledPad,
} from "./village-elevation-levels";
export { VILLAGE_PAD_BLEND } from "./village-elevation-field";
export type { ISpawnTownGround } from "./village-site";
export type { IVillageRollingLand, IVillageTerracedLand, TVillageLand } from "./village-land";
