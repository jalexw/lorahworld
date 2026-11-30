// Structures — the goblin camps, wizard totems and abandoned castles the
// world generator scatters across the land, the garrisons that defend them,
// and the loot tables the castles' chests are filled from.

export {
  structureTypeIds,
  isStructureTypeId,
  structureSiteKey,
} from "./StructureType";
export type {
  StructureTypeId,
  IStructureBlock,
  IStructureGarrison,
  IStructureDefinition,
  IFixedStructureDefinition,
  ICastleStructureDefinition,
  IVillageStructureDefinition,
  IVillageSite,
  IStructurePlan,
  IStructureSite,
  IStructureSiteGround,
  StructureSiteKey,
} from "./StructureType";
export {
  STRUCTURE_TYPES,
  getStructureDefinition,
  listStructureDefinitions,
} from "./structures/registry";
export { GOBLIN_CAMP } from "./structures/goblin-camp";
export { WIZARD_TOTEM, WIZARD_TOTEM_HEIGHT } from "./structures/wizard-totem";
export { ABANDONED_CASTLE } from "./structures/abandoned-castle";
export { VILLAGE } from "./structures/village";
export { TOWN } from "./structures/town";
export {
  structureBlocks,
  structureBlocksInChunk,
  structureFootprint,
  isCellInStructureClearing,
  isCellInAnyStructureClearing,
  isCellKeptBareByStructure,
  isMultiChunkStructure,
} from "./structure-blocks";
export {
  STRUCTURE_GARRISON_CHECK_INTERVAL_SECONDS,
  STRUCTURE_GUARD_LEASH_RADIUS,
  HOSTILE_STRUCTURE_SPAWN_EXCLUSION_CHUNKS,
  ABANDONED_CASTLE_SPAWN_EXCLUSION_CHUNKS,
  VILLAGE_SPAWN_EXCLUSION_CHUNKS,
} from "./structure-constants";
export type { IAbandonedCastleSpec } from "./castle/AbandonedCastleSpec";
export {
  rollAbandonedCastleLayout,
  abandonedCastleMaxExtent,
  abandonedCastleMinExtent,
  abandonedCastleFootprintRange,
  type IAbandonedCastleLayout,
} from "./castle/castle-layout";
export {
  planCastleSite,
  sampleCastleSite,
  castleSiteSeed,
  castleSiteSpanChunks,
  castleSiteGroundCellY,
  isCellInCastleSite,
  type ICastleSiteChunk,
  type TCastleSiteGround,
} from "./castle/castle-site";
export { castleTileToCell, rotatedCastleSize } from "./castle/castle-transform";
export { abandonedCastleBlocks, abandonedCastleCellKeys } from "./castle/castle-blocks";
export * from "./loot";
export { createStructureSiteStateSchema } from "./StructureSiteState";
export type { StructureSiteState } from "./StructureSiteState";
