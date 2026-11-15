// chatPing.ts
//
// Latency probe for the chat's /ping command: acknowledge immediately so the
// client's elapsed time is the round-trip latency.

import { error } from "@/utils/logger";
import type { TSocketEventHandler } from "../SocketEventHandler";

const chatPing: TSocketEventHandler<"chatPing"> =
  ({ socket }) =>
  (ack: unknown): void => {
    if (typeof ack !== "function") {
      error(
        `Ignoring chatPing from socket '${socket.id}': no acknowledgement callback.`,
      );
      return;
    }
    ack();
  };

export default chatPing;
