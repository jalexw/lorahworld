// disconnect.ts
//
// Socket.IO's reserved `disconnect` event (not part of ClientToServerEvents,
// so the builder registers it beside the registry): a dropped connection
// leaves its world exactly like playerLeave. The reason is logged — a
// "ping timeout" is a client that left the heartbeat unanswered (see
// utils/socket-heartbeat-config.ts). Everyone's player list loses them,
// and their party hears they are away if no other connection is left.

import { log } from "@/utils/logger";
import type { ISocketHandlerContext } from "../SocketHandlerContext";

export function createDisconnectListener({
  socket,
  worlds,
  playerList,
  parties,
}: ISocketHandlerContext): (reason?: string) => void {
  return (reason?: string): void => {
    log(`Game socket disconnected: '${socket.id}' (${reason ?? "no reason given"})`);
    worlds.leave(socket);
    playerList?.schedule();
    // A party member whose last connection this was is away, for a while
    if (socket.data.uid) {
      parties?.onSocketDisconnected(socket.data.uid, socket.id);
    }
  };
}

export default createDisconnectListener;
