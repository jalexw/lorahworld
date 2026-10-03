// /perf — the server's latest performance report (admin): for each running
// world, its ticks per second against the target, tick time percentiles,
// how long movement inputs waited for a tick, what the time went on and the
// heaviest ticks broken down; and the main thread's event loop lag and
// busiest work. The full JSON report goes to the browser console.

import type { QueryServerPerformanceResponse } from "@lorahworld/common/SocketEvents";
import { formatServerPerfReport } from "@lorahworld/common/Perf";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  reportAcknowledgement,
} from "../acknowledged-command";

const perf: IChatCommandDefinition = {
  usage: "/perf",
  description: "Show the server's tick times and what they are spent on.",
  adminOnly: true,
  run: (_args, { connection, addSystemMessage }): void => {
    reportAcknowledgement<QueryServerPerformanceResponse>(
      connection.queryServerPerformance(CHAT_COMMAND_ACK_TIMEOUT_MS),
      addSystemMessage,
      {
        refused: "Could not read the performance report",
        failed: "Reading the performance report failed",
        accepted: (response) => {
          console.info("[perf] server performance report", response.report);
          return [
            ...formatServerPerfReport(response.report, { maxSpans: 5, maxHeavyTicks: 1 }),
            "(Full report logged to the browser console.)",
          ];
        },
      },
    );
  },
};

export default perf;
