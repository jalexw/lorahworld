// Spawn points: the bed each player has made theirs in this world (see
// `@/Blocks/bed-block-types.ts` and `@/player/spawn-points.ts`).

export { resolveUseBed } from "./apply-use-bed";
export type { IUseBedOpts } from "./apply-use-bed";
export { resolveBedSpawn } from "./bed-spawn";
export type { TBedSpawn } from "./bed-spawn";
export { bedsideCells, findBedsideSpawnPosition } from "./bedside-spawn";
export {
  getPlayerSpawnPoints,
  setPlayerSpawnPoints,
  getPlayerSpawnCellInWorld,
  setPlayerSpawnCellInWorld,
} from "./player-spawn-points";
export type { TSpawnPointLogEntry } from "./spawn-point-log";
