// Dungeon objectives — what has to die before a dungeon's way out opens.

export {
  dungeonObjectiveIds,
  isDungeonObjectiveId,
  type DungeonObjectiveId,
  type IDungeonObjectiveDefinition,
} from "./DungeonObjective";
export {
  DUNGEON_OBJECTIVES,
  getDungeonObjectiveDefinition,
  listDungeonObjectiveDefinitions,
  dungeonObjectiveTargets,
  isDungeonObjectiveMet,
} from "./registry";
export { SLAY_ALL_OBJECTIVE } from "./slay-all";
export { SLAY_BOSSES_OBJECTIVE } from "./slay-bosses";
export { nameDungeonTargets, nameDungeonTargetsCapitalised } from "./name-dungeon-targets";
