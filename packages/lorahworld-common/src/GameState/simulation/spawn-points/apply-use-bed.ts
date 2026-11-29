// apply-use-bed.ts
//
// Making a bed your spawn point (`useBed`, a right click on one): a living
// player within reach of a cell that holds a bed makes it their spawn point
// in this world, and hears so. A malformed request throws (the socket layer
// already validated the wire schema); an ineffective one — a dead or
// unspawned player, a cell out of reach or holding no bed — is ignored.
// Beds work whatever the world's building setting: making one yours
// changes no block.

import type { UseBedRequest } from "@/SocketEvents/UseBedRequest";
import { getWorldBlock } from "@/Blocks/WorldBlockData";
import { isBedBlockType } from "@/Blocks/bed-block-types";
import type { BlockCellPosition } from "@/Blocks/Block";
import type { ILorahworldServerGameState } from "../../game-state-schema";
import { validateBlockEditActor } from "../block-edit-checks";
import { setPlayerSpawnCellInWorld } from "./player-spawn-points";
import type { TSpawnPointLogEntry } from "./spawn-point-log";

export interface IUseBedOpts {
  /** Mutated in place. */
  state: ILorahworldServerGameState;
  log: (entry: TSpawnPointLogEntry) => void;
}

/** Make the requested bed the player's spawn point; true when it was. */
export function resolveUseBed(opts: IUseBedOpts, request: UseBedRequest): boolean {
  if (request.type !== "useBed") {
    throw new TypeError("Invalid request instance for using a bed! type !== 'useBed'");
  }
  const { state } = opts;
  const cell: BlockCellPosition = [request.position[0], request.position[1], request.position[2]];
  if (!validateBlockEditActor(opts, request.uid, cell)) {
    return false;
  }
  const block = getWorldBlock(state.blocks, cell);
  if (!block || !isBedBlockType(block.block_type)) {
    return false;
  }
  setPlayerSpawnCellInWorld(state, request.uid, cell);
  opts.log({ kind: "spawnPointUpdated", uid: request.uid, position: cell, reason: "set" });
  return true;
}

export default resolveUseBed;
