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

import type { AnnounceWorldJoinedEvent } from "@lorahworld/common/SocketEvents";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";
import { clearWorldScopedStores } from "./clear-world-scoped-stores";

export function beginWorldSession(event: AnnounceWorldJoinedEvent): void {
  clearWorldScopedStores();
  useJoinedWorldStore.getState().setJoinedWorld(event.world);
}

export default beginWorldSession;
