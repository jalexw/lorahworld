// The dungeon steps: a dungeon world's own (posting its roster, counting
// the slain, opening the way out) and an overworld's rifts to dungeons.

export type {
  TDungeonLogEntry,
  TDungeonProgressLogEntry,
  TDungeonWorldMessageLogEntry,
  TDungeonPortalOpenedLogEntry,
  TDungeonPortalClosedLogEntry,
} from "./dungeon-log";
export {
  advanceDungeon,
  dungeonLayoutForState,
  dungeonExitGatePlan,
  dungeonStatusForState,
  type IAdvanceDungeonOpts,
} from "./advance-dungeon";
export {
  placeDungeonGate,
  removeDungeonGate,
  isDungeonGateOpen,
} from "./dungeon-gate-blocks";
export {
  findDungeonPortalSpot,
  type IDungeonPortalSpot,
  findDungeonPortalSpotNear,
  planDungeonPortalAt,
} from "./find-dungeon-portal-spot";
export { resolveOpenDungeonPortal } from "./apply-admin-open-dungeon-portal";
export {
  DUNGEON_PORTAL_NOTICE_RADIUS,
  closeDungeonPortalSite,
  closeExpiredDungeonPortals,
  openDungeonPortalSite,
  spawnDungeonPortalsIfDue,
  type IDungeonPortalSiteOpts,
  type TDungeonPortalDestination,
} from "./dungeon-portal-sites";
export {
  applyDungeonPortalsSetting,
  type IApplyDungeonPortalsSettingResult,
} from "./apply-set-dungeon-portals";
export { generateSpawnLocationForWorld } from "./dungeon-spawn-location";
export {
  playerDungeonsCleared,
  setPlayerDungeonsCleared,
  creditDungeonClear,
} from "./dungeon-clears";
