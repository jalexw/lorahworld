// Villages — the villages the world generator lays out (see `@/Structures`'
// `village` and `town`): their specs, the layout rolled from a site's seed
// (square, streets, buildings from the map editor's prefabs, farm plots, the
// villagers who give quests, and the decor laid over it all), the site a
// village stands on and the ground it shapes there, and its blocks.

export {
  villageZones,
  type IVillageSpec,
  type IVillageBuildingWeight,
  type IVillageLandmark,
  type IVillageLaneSpec,
  type IVillageOutskirtsSpec,
  type IVillageResidentSpec,
  type IVillageZoneSpec,
  type TVillageRange,
  type TVillageZone,
} from "./VillageSpec";
export {
  VILLAGE_STYLES,
  villageStyleIds,
  type IVillagePalette,
  type IVillageStyle,
  type IVillageYardPalette,
  type TVillageStyleId,
} from "./village-styles";
export { villageZoneAt } from "./village-zones";
export type { IVillageRect } from "./village-rect";
export { rectContainsCell, rectsOverlap, growRect, translateRect } from "./village-rect";
export {
  villageBuildingRect,
  villageFrontDirection,
  villageBuildingFrontPost,
  villageDoorstep,
  type IVillageBuilding,
  type IVillageDoorstep,
} from "./village-building";
export {
  villageRoadDirections,
  villageStreetRun,
  type IVillageStreetRun,
  type TVillageRoadDirection,
} from "./village-streets";
export { VILLAGE_BACK_LOT_CLEARANCE } from "./village-back-lots";
export {
  villageCellUses,
  villageCellKey,
  villageCellOfKey,
  type IVillageCells,
  type TVillageCellKey,
  type TVillageCellUse,
} from "./village-cells";
export {
  villageLotRect,
  cellDistanceToRect,
  nearestVillageRoad,
  isAtVillageRoadEdge,
  isBeforeVillageDoor,
  isNearVillager,
} from "./village-queries";
export * from "./decor";
export * from "./flora";
export {
  planVillageLayout,
  rollVillageLayout,
  type IVillageLayout,
  type IVillageLot,
  type IVillagePlan,
  type IVillageRoad,
  type IVillageTrail,
  type TVillageCell,
  type IVillageResidentPost,
} from "./village-layout";
export {
  VILLAGE_CLEARING_MARGIN,
  villageSiteSeed,
  villagePlanLayout,
  villageClearing,
  villageSiteFootprint,
  villageSiteReach,
  villageMaxReach,
  villageSiteSpanChunks,
  villageSiteStartRange,
  planVillageSite,
  planSpawnTown,
} from "./village-site";
export type { IVillageGroundSketch } from "./village-ground-sketch";
export { VILLAGE_RESTING_LIFT, villageElevation, type IVillageElevation } from "./village-elevation";
export { VILLAGE_PAD_MARGIN, villageLayoutPads, type IVillagePad } from "./village-pads";
export { villageBlocks, villageBlocksInChunk } from "./village-blocks";
export { isCellInVillageClearing, villageSurfaceAt, isCellKeptBareByVillage } from "./village-ground";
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
