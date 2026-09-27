// disconnect.ts
//
// Socket.IO's reserved `disconnect` event (not part of ClientToServerEvents,
// so the builder registers it beside the registry): a dropped connection
// leaves its world exactly like playerLeave.

import { log } from "@/utils/logger";
import type { ISocketHandlerContext } from "../SocketHandlerContext";

export function createDisconnectListener({
  socket,
  worlds,
}: ISocketHandlerContext): () => void {
  return (): void => {
    log(`Game socket disconnected: '${socket.id}'`);
    worlds.leave(socket);
  };
}

export default createDisconnectListener;
