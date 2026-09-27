import type { AnnounceCharacterActionRejectedEvent } from "@lorahworld/common/SocketEvents";
import type { TGameServerSocket } from "../SocketHandlerContext";

/** Tell the requesting socket why a character action was refused. */
export function rejectCharacterAction(
  socket: TGameServerSocket,
  action: AnnounceCharacterActionRejectedEvent["action"],
  reason: string,
): void {
  socket.emit("characterActionRejected", {
    type: "characterActionRejected",
    action,
    reason,
  });
}

export default rejectCharacterAction;
