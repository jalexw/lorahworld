// begin-world-session.ts
//
// What the client does when the server announces it has been placed into a
// world (`worldJoined`). The server sends that event before the socket
// enters the world's rooms, and the socket stream is ordered, so it splits
// what this client hears in two: everything before it belongs to wherever
// the player was (the tail of a world being swapped away from — its chunk
// payloads, mobs and cracks keep coming until the server handles the
// client's leave — or a visit before a trip to the lobby), everything
// after it to the joined world. Starting from empty stores right here is
// what keeps one world from leaking into the next.
//
// The announcement names whose join it answers. Only one meant for this
// client's own player — its uid *and* the character it joined as — may
// wipe the stores; anything else is refused untouched.

import type { AnnounceWorldJoinedEvent } from "@lorahworld/common/SocketEvents";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";
import { clearWorldScopedStores } from "./clear-world-scoped-stores";

/** The player this client controls, as a join names it. */
export interface IWorldSessionPlayer {
  uid: string;
  character_id: string;
}

/** Whether a worldJoined answers this player's own join. */
export function isWorldJoinedForPlayer(
  event: AnnounceWorldJoinedEvent,
  player: IWorldSessionPlayer,
): boolean {
  return (
    event.uid === player.uid && event.character_id === player.character_id
  );
}

/**
 * Start the announced world session for `player`: clear every world-scoped
 * store and record the joined world. Returns false, changing nothing, when
 * the announcement is not for this player.
 */
export function beginWorldSession(
  event: AnnounceWorldJoinedEvent,
  player: IWorldSessionPlayer,
): boolean {
  if (!isWorldJoinedForPlayer(event, player)) {
    return false;
  }
  clearWorldScopedStores();
  useJoinedWorldStore.getState().setJoinedWorld(event.world);
  return true;
}

export default beginWorldSession;
