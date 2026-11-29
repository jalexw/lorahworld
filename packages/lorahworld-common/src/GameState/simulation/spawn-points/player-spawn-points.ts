// player-spawn-points.ts
//
// The game state's spawn points (`state.player_spawn_points`): every
// world's bed each player in this world has made theirs, carried whole
// from the join to the leave (see `@/player/spawn-points.ts`), of which
// this world only ever reads and writes its own.

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { BlockCellPosition } from "@/Blocks/Block";
import {
  findSpawnPointInWorld,
  normalizePlayerSpawnPoints,
  withSpawnPointInWorld,
  type IPlayerSpawnPoint,
} from "@/player/spawn-points";

type TSpawnPointsState = Pick<ILorahworldServerGameState, "world" | "player_spawn_points">;

/** Every spawn point a player has, in any world. */
export function getPlayerSpawnPoints(state: TSpawnPointsState, uid: string): readonly IPlayerSpawnPoint[] {
  return state.player_spawn_points?.[uid] ?? [];
}

/** Write a player's whole list (the join); an empty one leaves no record. */
export function setPlayerSpawnPoints(
  state: TSpawnPointsState,
  uid: string,
  spawn_points: readonly IPlayerSpawnPoint[],
): void {
  const next = normalizePlayerSpawnPoints(spawn_points);
  if (next.length > 0) {
    (state.player_spawn_points ??= {})[uid] = next;
  } else if (state.player_spawn_points) {
    delete state.player_spawn_points[uid];
  }
}

/** The bed a player has made theirs in this world, or null. */
export function getPlayerSpawnCellInWorld(state: TSpawnPointsState, uid: string): BlockCellPosition | null {
  return findSpawnPointInWorld(getPlayerSpawnPoints(state, uid), state.world)?.cell ?? null;
}

/** Make a bed a player's spawn point in this world, or (null) clear it. */
export function setPlayerSpawnCellInWorld(
  state: TSpawnPointsState,
  uid: string,
  cell: BlockCellPosition | null,
): void {
  setPlayerSpawnPoints(state, uid, withSpawnPointInWorld(getPlayerSpawnPoints(state, uid), state.world, cell));
}
