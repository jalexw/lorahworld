// Dungeons — fixed-size worlds of monster-filled halls behind rifts that open
// in the overworld, with a way out only once the dungeon's objective is met
// (every monster dead, or just the bosses).

export { dungeonTypeIds, isDungeonTypeId } from "./DungeonType";
export type {
  DungeonTypeId,
  DungeonPortalUnlock,
  IDungeonTypeDefinition,
  IDungeonRosterEntry,
  IFixedDungeonLayoutSpec,
  IProceduralDungeonLayoutSpec,
  TDungeonLayoutSpec,
} from "./DungeonType";
export type { ICastleDungeonLayoutSpec } from "./castle";
export {
  DUNGEON_TYPES,
  getDungeonTypeDefinition,
  listDungeonTypeDefinitions,
  findDungeonTypeByTerrainGenerator,
} from "./dungeons/registry";
export { OLD_CRYPT, OLD_CRYPT_MAP } from "./dungeons/old-crypt";
export { CATACOMBS } from "./dungeons/catacombs";
export { BARROW } from "./dungeons/barrow";
export { SPIDER_WARREN } from "./dungeons/spider-warren";
export { GOLEM_FORGE, GOLEM_FORGE_MAP } from "./dungeons/golem-forge";
export { DEMON_CASTLE } from "./dungeons/demon-castle";
export {
  normalizeClearedDungeons,
  createClearedDungeonsSchema,
  withClearedDungeon,
} from "./cleared-dungeons";
export {
  listRiftDungeonTypes,
  dungeonsToClearForRift,
  dungeonsLeftToClearForRift,
  isRiftDungeonUnlocked,
  listRiftDungeonTypesUnlockedFor,
  rollRiftDungeonType,
  describeRiftUnlockProgress,
} from "./dungeon-unlocks";
export {
  DUNGEON_ORIGIN_X,
  DUNGEON_ORIGIN_Z,
  DUNGEON_FLOOR_Y,
  isTileOnDungeonMap,
  isDungeonWallTile,
  worldCellToDungeonTile,
  dungeonTileFloorCell,
  dungeonTileCentre,
  dungeonWorldBounds,
  countDungeonFloorTiles,
  isTileInDungeonArea,
} from "./DungeonLayout";
export type {
  DungeonTile,
  IDungeonLayout,
  IDungeonMonsterSpawn,
  IDungeonTileArea,
} from "./DungeonLayout";
export {
  UNREACHABLE,
  dungeonHomeField,
  homeFieldAt,
  isDungeonTileWalkable,
  nextStepHome,
} from "./dungeon-navigation";
export {
  DUNGEON_HOARD_MIN_STEPS,
  dungeonHoardTile,
  dungeonHoardFacing,
} from "./dungeon-hoard";
export {
  FIXED_DUNGEON_MAP_LEGEND,
  parseDungeonMap,
  hasRoomForExitGate,
  exitGateRoomTiles,
  DUNGEON_EXIT_GATE_AXIS,
} from "./parse-dungeon-map";
export { generateProceduralDungeonLayout } from "./procedural/procedural-dungeon-layout";
export {
  generateCastleDungeonLayout,
  planCastle,
  CASTLE_WALL_THICKNESS,
  CASTLE_GATE_WIDTH,
  CASTLE_MOAT_STEP_SPACING,
  CASTLE_DRAWBRIDGE_WIDTH,
  MIN_CASTLE_WARD_DEPTH,
  MIN_CASTLE_KEEP_FLANK,
  castleEdgeDistance,
  isCastleWallWalkTile,
  planWallWalkFlights,
  wallCourses,
  wallWalkFlightTiles,
  type ICastlePlan,
  type ICastleRampartsSpec,
  type ICastleWardPlan,
  type ITileRect,
  type IWallWalkFlight,
} from "./castle";
export {
  dungeonTileGround,
  dungeonWallColumnAt,
  hasDungeonGroundPatches,
  type IDungeonWallColumn,
  type IDungeonGroundPatch,
  type IDungeonFeatureBlock,
  type IDungeonLayoutFeatures,
  type IDungeonTileGround,
} from "./dungeon-layout-features";
export {
  dungeonGroundSurfaces,
  dungeonGroundFaces,
  dungeonGroundTerrains,
} from "./dungeon-ground-terrains";
export { walkDistancesFrom } from "./procedural/walk-distances";
export { resolveDungeonLayout } from "./resolve-dungeon-layout";
export {
  summarizeDungeonProgress,
  summarizeDungeonLayoutProgress,
  type IDungeonProgressSummary,
} from "./dungeon-progress";
export {
  dungeonObjectiveIds,
  isDungeonObjectiveId,
  DUNGEON_OBJECTIVES,
  getDungeonObjectiveDefinition,
  listDungeonObjectiveDefinitions,
  dungeonObjectiveTargets,
  isDungeonObjectiveMet,
  SLAY_ALL_OBJECTIVE,
  SLAY_BOSSES_OBJECTIVE,
  nameDungeonTargets,
  nameDungeonTargetsCapitalised,
} from "./objectives";
export type {
  DungeonObjectiveId,
  IDungeonObjectiveDefinition,
} from "./objectives";
export {
  createDungeonTerrainGenerator,
  doesChunkOverlapDungeon,
} from "./dungeon-terrain-generator";
export { listDungeonTerrainGenerators } from "./dungeon-terrain-generators";
export {
  DUNGEON_GATE_AXES,
  DUNGEON_GATE_WIDTH,
  DUNGEON_GATE_HEIGHT,
  DUNGEON_GATE_RIFT_WIDTH,
  DUNGEON_GATE_RIFT_HEIGHT,
  DUNGEON_GATE_ARRIVAL_DISTANCE,
  dungeonGateLayout,
  dungeonGateBlocks,
  dungeonGateFootprint,
  dungeonGateApproaches,
  dungeonGateArrivalColumns,
  dungeonGateRiftMiddle,
  dungeonGateArrivalPosition,
} from "./dungeon-gate";
export type {
  DungeonGateAxis,
  IDungeonGatePlan,
  IDungeonGateCell,
} from "./dungeon-gate";
export {
  DUNGEON_PORTAL_SPAWN_INTERVAL_SECONDS,
  DUNGEON_PORTAL_SPAWN_CHANCE,
  MAX_OPEN_DUNGEON_PORTALS,
  DUNGEON_PORTAL_LIFETIME_SECONDS,
  DUNGEON_PORTAL_SPAWN_MIN_RADIUS,
  DUNGEON_PORTAL_SPAWN_MAX_RADIUS,
  DUNGEON_PORTAL_PLACEMENT_ATTEMPTS,
} from "./dungeon-constants";
export { DUNGEON_WORLD_ID_PREFIX, createDungeonWorldId } from "./dungeon-world-id";
export {
  createWorldDungeonProgressSchema,
  createWorldDungeonSchema,
  createDungeonStateSchema,
  createDungeonPortalSiteSchema,
} from "./DungeonState";
export type {
  WorldDungeonProgress,
  WorldDungeon,
  DungeonState,
  DungeonPortalSite,
} from "./DungeonState";
