// /ping — measure the round trip to the server.

import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import { CHAT_COMMAND_ACK_TIMEOUT_MS } from "../acknowledged-command";

const ping: IChatCommandDefinition = {
  usage: "/ping",
  description: "Measure your round-trip latency to the server.",
  run: (_args, { connection, addSystemMessage }): void => {
    connection
      .ping(CHAT_COMMAND_ACK_TIMEOUT_MS)
      .then((roundTripMs: number): void => {
        addSystemMessage(
          `Pong! Round-trip latency: ${Math.max(1, Math.round(roundTripMs))}ms`,
        );
      })
      .catch((e: unknown): void => {
        addSystemMessage(
          `Ping failed: ${e instanceof Error ? e.message : String(e)}`,
        );
      });
  },
};

export default ping;
