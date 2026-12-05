// world-swap.ts
//
// Moving a player from one world to another (an admin's `swapWorld`, or a
// portal contact). A swap is never a server-side teleport: it records where
// the player's next join lands (PendingWorldSwaps) and tells their sockets
// with `worldSwapped`, and the client leaves and rejoins in place.

import type {
  IPortalContact,
  IPortalContactDungeonEntrance,
} from "@lorahworld/common/GameState";
import type { AnnounceWorldSwappedEvent } from "@lorahworld/common/SocketEvents";
import type { IGameServerSocket } from "@/transport/GameServerTransport";
import { socketIdsPlaying } from "./connected-players";
import { connectedSocket, type IWorldManagerState } from "./WorldManagerState";

/** What a swap initiation needs to know (admin command and portal alike). */
export interface IInitiateWorldSwapOpts {
  uid: string;
  /** World the player is being moved out of (guards against stale requests). */
  from_world_id: string;
  to_world_id: string;
  /** Player-facing explanation carried on the worldSwapped event. */
  reason: string;
  /**
   * Where in the destination the player arrives (a dungeon's way out puts
   * them in front of the rift they went in by); absent for the
   * destination's own spawn rules.
   */
  arrival_position?: [number, number, number];
  /**
   * Set when the player is stepping through the tutorial's rift out: their
   * arrival finishes the tutorial (and starts them afresh).
   */
  completes_tutorial?: boolean;
}

/** A portal contact, resolved to the world it happened in. */
export interface IPortalWorldSwapRequest {
  uid: string;
  from_world_id: string;
  destination_world_id: string;
  /** Set for a rift to a dungeon: the dungeon world may not exist yet. */
  dungeon_entrance?: IPortalContactDungeonEntrance;
  /** Where in the destination the portal puts the player, if it says. */
  arrival_position?: [number, number, number];
}

/** A portal contact a world reported, resolved to that world. */
export function portalWorldSwapRequest(
  from_world_id: string,
  contact: IPortalContact,
): IPortalWorldSwapRequest {
  return {
    uid: contact.uid,
    from_world_id,
    destination_world_id: contact.destination_world_id,
    ...(contact.dungeon_entrance ? { dungeon_entrance: contact.dungeon_entrance } : {}),
    ...(contact.arrival_position ? { arrival_position: contact.arrival_position } : {}),
  };
}

export interface IWorldSwapGuards {
  /** The tutorial world: nobody is ever sent back into it. */
  tutorial_world_id: string | null;
  isClosing: (world_id: string) => boolean;
  /** Whether a swap for the player is already pending (and unexpired). */
  isPending: (uid: string) => boolean;
}

/**
 * Whether a swap may start, before looking for the player's sockets: not
 * into the world they are in, nor into the tutorial (only a new
 * character's join ever lands there), nor into a world being deleted, nor
 * while a swap for them is already pending — which absorbs the portal
 * re-reports that keep arriving while the player stands in the portal
 * waiting for their client to remount.
 */
export function mayStartWorldSwap(
  { uid, from_world_id, to_world_id }: IInitiateWorldSwapOpts,
  guards: IWorldSwapGuards,
): boolean {
  return (
    to_world_id !== from_world_id &&
    to_world_id !== guards.tutorial_world_id &&
    !guards.isClosing(to_world_id) &&
    !guards.isPending(uid)
  );
}

/**
 * Start moving a player from one world to another: record where their next
 * join should land and tell their socket(s) via `worldSwapped`, prompting
 * the client to leave and rejoin in place. Nothing is torn down here — the
 * player's own leave (part of the client's remount) runs the normal exit
 * path, and a client that never rejoins simply stays put until the pending
 * destination expires.
 *
 * Returns false without side effects when the swap may not start (see
 * {@link mayStartWorldSwap}), or the player is not (or no longer — a stale
 * portal report) in the source world.
 *
 * In insecure dev mode one uid may have several sockets in the world; all
 * of them are told, but the single pending destination is consumed by
 * whichever rejoins first (the rest land in the default world).
 */
export function initiateWorldSwap(
  state: IWorldManagerState,
  opts: IInitiateWorldSwapOpts,
): boolean {
  const { uid, from_world_id, to_world_id, reason } = opts;
  const now: number = Date.now();
  const allowed: boolean = mayStartWorldSwap(opts, {
    tutorial_world_id: state.opts.tutorial?.world_id ?? null,
    isClosing: (world_id: string): boolean => state.worlds.isClosing(world_id),
    isPending: (pending_uid: string): boolean => state.swaps.isPending(pending_uid, now),
  });
  if (!allowed) {
    return false;
  }
  const targets: IGameServerSocket[] = socketIdsPlaying(
    state.sockets.entries(),
    uid,
    from_world_id,
  )
    .map((socketId: string) => connectedSocket(state, socketId))
    .filter((socket): socket is IGameServerSocket => socket !== undefined);
  if (targets.length === 0) {
    return false;
  }
  state.swaps.record(uid, to_world_id, opts, now);
  const event: AnnounceWorldSwappedEvent = {
    type: "worldSwapped",
    world: to_world_id,
    from_world: from_world_id,
    reason,
  };
  for (const socket of targets) {
    socket.emit("worldSwapped", event);
  }
  state.opts.logger.log(
    `Player '${uid}' is being moved from world '${from_world_id}' to world '${to_world_id}' (${reason}).`,
  );
  return true;
}
