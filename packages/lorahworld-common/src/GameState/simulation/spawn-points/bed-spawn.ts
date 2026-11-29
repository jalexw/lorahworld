// bed-spawn.ts
//
// Where a spawn that would put a player at the world's spawn puts them
// instead when they have a bed here: beside it (`bedside-spawn.ts`). A bed
// that has gone since — broken, or replaced by something else — is
// forgotten, and the spawn falls back to the world's, the player told why
// (`bed_missing`).

import { getWorldBlock } from "@/Blocks/WorldBlockData";
import { getWorldBlockFacing } from "@/Blocks/Block";
import { isBedBlockType } from "@/Blocks/bed-block-types";
import { DEFAULT_BLOCK_FACING } from "@/Blocks/block-facing";
import type { IPlayerCollisionBody, IWorldCollision } from "@/physics/collision";
import type { ILorahworldServerGameState } from "../../game-state-schema";
import { findBedsideSpawnPosition } from "./bedside-spawn";
import { getPlayerSpawnCellInWorld, setPlayerSpawnCellInWorld } from "./player-spawn-points";
import type { TSpawnPointLogEntry } from "./spawn-point-log";

export type TBedSpawn =
  /** Wake beside the bed, here. */
  | { kind: "bed"; position: [number, number, number] }
  /** The bed is gone (and now forgotten): the world's spawn it is. */
  | { kind: "missing" };

/**
 * A player's bed spawn in this world, or null for none. A missing bed is
 * cleared from their spawn points and logged (`bed_missing`).
 */
export function resolveBedSpawn(
  state: ILorahworldServerGameState,
  collision: IWorldCollision,
  uid: string,
  body: IPlayerCollisionBody,
  log: (entry: TSpawnPointLogEntry) => void,
): TBedSpawn | null {
  const cell = getPlayerSpawnCellInWorld(state, uid);
  if (!cell) {
    return null;
  }
  const block = getWorldBlock(state.blocks, cell);
  if (!block || !isBedBlockType(block.block_type)) {
    setPlayerSpawnCellInWorld(state, uid, null);
    log({ kind: "spawnPointUpdated", uid, position: null, reason: "bed_missing" });
    return { kind: "missing" };
  }
  const facing = getWorldBlockFacing(block) ?? DEFAULT_BLOCK_FACING;
  return { kind: "bed", position: findBedsideSpawnPosition(collision, cell, facing, body) };
}
