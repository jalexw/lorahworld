// world-exits.ts
//
// The ways a socket stops playing in a world: its player leaves (or
// disconnects), an admin deletes the world under it, or the server shuts
// every world down. Each drops the socket's world association and its
// world's rooms.

import type { ISocketAssociation } from "@/SocketUserMap";
import type { IGameServerSocket } from "@/transport/GameServerTransport";
import type WorldHandle from "../WorldHandle";
import { playerRoomName, worldRoomName } from "../room-names";
import { connectedSocket, type IWorldManagerState } from "./WorldManagerState";

/** What `WorldManager.shutdown` stopped. */
export interface IWorldManagerShutdownSummary {
  /** Worlds that were running (or spawning) and are now closed. */
  worlds: number;
  /** Players who were in a world, and whose state was saved as it stopped. */
  players: number;
}

/** Take a socket out of its world's broadcast room and its own player room. */
function leaveWorldRooms(
  socket: IGameServerSocket | undefined,
  { world_id, uid }: ISocketAssociation,
): void {
  void socket?.leave(worldRoomName(world_id));
  void socket?.leave(playerRoomName(world_id, uid));
}

/** A playerLeave or disconnect: the socket leaves its world (if it is in one). */
export function leaveWorld(state: IWorldManagerState, socket: IGameServerSocket): void {
  const association: ISocketAssociation | undefined = state.sockets.remove(socket.id);
  if (!association) {
    return;
  }
  state.opts.onPlayersChanged?.();
  leaveWorldRooms(socket, association);
  const handle: WorldHandle | undefined = state.worlds.get(association.world_id);
  if (!handle) {
    return;
  }
  // Their next join waits for what they carried out to be written;
  // registered before the leave is sent so the world's report can never
  // beat the wait
  state.leaveSaves.track(association.uid, handle.awaitPlayerStateSaved(association.uid));
  handle.sendInput({ type: "input", kind: "leave", uid: association.uid });
  handle.removePlayer();
  state.opts.logger.log(
    `Player '${association.uid}' left world '${association.world_id}' (socket '${socket.id}').`,
  );
}

/**
 * Kick every player out of a world and tear its worker down, for an admin
 * deleting the world. Each socket in the world is dropped from the world's
 * rooms and has its association removed; the worker is then closed and
 * awaited, so when this resolves no more terrain/block writes for the
 * world are in flight. New joins into the world are refused until it is
 * released (after the caller has finished the database side of the
 * deletion).
 *
 * The kicked sockets are *not* told anything here: the deletion is still
 * in progress, so where they should go (the lobby, or the regenerated
 * world) is not yet known. Returns their socket ids so the caller can tell
 * them (`WorldManager.notifyWorldDeleted`) once the deletion has completed.
 */
export async function closeWorld(
  state: IWorldManagerState,
  worldId: string,
): Promise<readonly string[]> {
  state.worlds.beginClosing(worldId);
  const kicked: string[] = [];
  for (const [socketId, association] of state.sockets.entries()) {
    if (association.world_id !== worldId) {
      continue;
    }
    state.sockets.remove(socketId);
    kicked.push(socketId);
    leaveWorldRooms(connectedSocket(state, socketId), association);
  }
  const handle: WorldHandle | undefined = state.worlds.get(worldId);
  if (handle) {
    await handle.close();
  }
  if (kicked.length > 0) {
    state.opts.onPlayersChanged?.();
    state.opts.logger.log(
      `Kicked ${kicked.length} player(s) out of world '${worldId}' for its deletion.`,
    );
  }
  return kicked;
}

/**
 * Stop every world for the server going down: joins are refused from now
 * on, and each world is closed like a deletion would — its loop stops,
 * everyone still in it has their state saved, and its queued writes are
 * flushed. Resolves once all of that has settled (each world's worker gets
 * the handle's usual grace to acknowledge before it is terminated). The
 * players' sockets are left connected: the host disconnects them once this
 * resolves.
 */
export async function shutdownWorlds(
  state: IWorldManagerState,
): Promise<IWorldManagerShutdownSummary> {
  state.shuttingDown = true;
  const handles: WorldHandle[] = state.worlds.all();
  let players: number = 0;
  for (const [socketId, association] of state.sockets.entries()) {
    state.sockets.remove(socketId);
    players++;
    leaveWorldRooms(connectedSocket(state, socketId), association);
  }
  await Promise.all(handles.map((handle: WorldHandle) => handle.close()));
  // Every save a rejoin could have waited on has settled with its world
  state.leaveSaves.clear();
  return { worlds: handles.length, players };
}
