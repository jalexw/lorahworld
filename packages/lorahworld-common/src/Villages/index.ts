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
export { villageBlocks, villageBlocksInChunk } from "./village-blocks";
export { isCellInVillageFootprint, villageSurfaceAt, isCellKeptBareByVillage } from "./village-ground";
export { villageResidentNpcId, villageResidentNpcs, villageCentrepieceCells } from "./village-residents";
