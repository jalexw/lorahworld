// queryServerPerformance.ts
//
// Admin command (the chat's `/perf`): the server's latest performance
// report — each running world's game loop over its last report window and
// the main thread's. Answered entirely through the acknowledgement, so one
// sent without it is ignored.

import { z } from "zod";
import type { QueryServerPerformanceResponse } from "@lorahworld/common/SocketEvents";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";

const queryServerPerformance: TSocketEventHandler<"queryServerPerformance"> =
  createAdminCommandHandler({
    event: "queryServerPerformance",
    requireAck: true,
    // The query takes no arguments.
    readRequest: (): Record<string, never> => ({}),
    schema: z.object({}).strict(),
    invalidRequestReason: "Invalid queryServerPerformance request.",
    notAdminReason: "Only admins can read the server's performance report.",
    failureReason: "Failed to build the performance report.",
    run: async (_request, { context }): Promise<QueryServerPerformanceResponse> => {
      if (!context.perf) {
        return { ok: false, reason: "This server keeps no performance report." };
      }
      return { ok: true, report: context.perf.report() };
    },
  });

export default queryServerPerformance;
