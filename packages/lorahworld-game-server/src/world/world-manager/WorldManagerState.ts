// WorldManagerState.ts
//
// What the WorldManager keeps, as the flows it is made of (joining,
// leaving, swapping, closing worlds) see it: the host's options, the live
// worlds, the sockets' world associations, and the bookkeeping that spans
// a player's worlds.

import type { IGameServerSocket } from "@/transport/GameServerTransport";
import SocketUserMap from "@/SocketUserMap";
import type { IWorldManagerOpts } from "./IWorldManagerOpts";
import WorldHandles from "./WorldHandles";
import PendingWorldSwaps from "./PendingWorldSwaps";
import PlayerModes from "./PlayerModes";
import PendingLeaveSaves from "./PendingLeaveSaves";

export interface IWorldManagerState {
  readonly opts: IWorldManagerOpts;
  readonly worlds: WorldHandles;
  /** socket id => the world (and player, character) it joined. */
  readonly sockets: SocketUserMap;
  readonly swaps: PendingWorldSwaps;
  readonly modes: PlayerModes;
  readonly leaveSaves: PendingLeaveSaves;
  /** Set by shutdown: no world spawns and nobody joins from then on. */
  shuttingDown: boolean;
}

export function createWorldManagerState(opts: IWorldManagerOpts): IWorldManagerState {
  return {
    opts,
    worlds: new WorldHandles(opts),
    sockets: new SocketUserMap(),
    swaps: new PendingWorldSwaps(),
    modes: new PlayerModes(),
    leaveSaves: new PendingLeaveSaves(),
    shuttingDown: false,
  };
}

/** The connected socket with this id, if it is still connected. */
export function connectedSocket(
  state: IWorldManagerState,
  socketId: string,
): IGameServerSocket | undefined {
  return state.opts.server.of("/").sockets.get(socketId);
}
