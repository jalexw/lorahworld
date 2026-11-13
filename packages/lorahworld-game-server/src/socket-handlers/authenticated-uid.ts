import { error } from "@/utils/logger";
import type { TGameServerSocket } from "./SocketHandlerContext";

/**
 * The uid the auth middleware bound to the socket, or undefined — logged as
 * an ignored `event` — when there is none.
 */
export function requireAuthenticatedUid(
  socket: TGameServerSocket,
  event: string,
): string | undefined {
  const uid: string | undefined = socket.data.uid;
  if (!uid) {
    error(`Ignoring ${event} from socket '${socket.id}': no authenticated uid.`);
  }
  return uid;
}

export default requireAuthenticatedUid;
