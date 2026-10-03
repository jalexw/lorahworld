// QueryServerPerformanceRequest.ts
//
// The admin `queryServerPerformance` command (the chat's `/perf`): the
// server's latest performance report — each running world's game loop over
// its last report window (tick times, the loop's real pace, how long
// movement inputs waited, what the heaviest ticks spent their time on) and
// the main thread's (socket handlers, relaying broadcasts, event loop lag).
// No arguments; the whole exchange is the acknowledgement, a refusal for
// players that are not admins.

import type { z as zod } from "zod";
import { createServerPerfReportSchema } from "@/Perf/perf-report";

export function createQueryServerPerformanceResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        report: createServerPerfReportSchema(z),
      })
      .strict(),
    z
      .object({
        ok: z.literal(false),
        reason: z.string().min(1),
      })
      .strict(),
  ]);
}

export type QueryServerPerformanceResponse = zod.infer<
  ReturnType<typeof createQueryServerPerformanceResponseSchema>
>;
