// Players coming and going in a world's state: joining, leaving, and the
// spawn schedule. Plain functions of the state (and log callbacks), held
// together by the game state builder's `GameStateBuilderPlayers` layer.

export { joinPlayer, validateJoinRequest, type IJoinPlayerLogs } from "./join-player";
export { removePlayer, type IRemovePlayerLogs } from "./remove-player";
export {
  bedSpawnLocation,
  playersDueToSpawn,
  schedulePlayerSpawn,
  type IScheduleSpawnOpts,
} from "./schedule-player-spawn";
export { spawnScheduledPlayer, spawnVitals, type ISpawnVitals } from "./spawn-scheduled-player";
