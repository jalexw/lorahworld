// Structures — the goblin camps and wizard totems the world generator
// scatters across the land, and the garrisons that defend them.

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
  IStructurePlan,
  StructureSiteKey,
} from "./StructureType";
export {
  STRUCTURE_TYPES,
  getStructureDefinition,
  listStructureDefinitions,
} from "./structures/registry";
export { GOBLIN_CAMP } from "./structures/goblin-camp";
export { WIZARD_TOTEM, WIZARD_TOTEM_HEIGHT } from "./structures/wizard-totem";
export {
  structureBlocks,
  isCellInStructureClearing,
  isCellInAnyStructureClearing,
} from "./structure-blocks";
export {
  STRUCTURE_GARRISON_CHECK_INTERVAL_SECONDS,
  STRUCTURE_GUARD_LEASH_RADIUS,
  HOSTILE_STRUCTURE_SPAWN_EXCLUSION_CHUNKS,
} from "./structure-constants";
export { createStructureSiteStateSchema } from "./StructureSiteState";
export type { StructureSiteState } from "./StructureSiteState";
