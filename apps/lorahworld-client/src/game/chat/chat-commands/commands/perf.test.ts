import { describe, expect, test } from "bun:test";
import type GameServerConnection from "@/lib/GameServerConnection";
import type { QueryServerPerformanceResponse } from "@lorahworld/common/SocketEvents";
import type { WorldPerfReport } from "@lorahworld/common/Perf";
import { runChatCommand, type IChatCommandContext } from "../../chat-commands";

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const summary = (max: number) => ({ count: 400, mean_ms: 1, p50_ms: 0.5, p95_ms: 3, p99_ms: max, max_ms: max });

const WORLD_REPORT: WorldPerfReport = {
  world_id: "lorahworld",
  window_started_at_ms: 1_700_000_000_000,
  window_ms: 10_000,
  tickrate: 40,
  budget_ms: 25,
  ticks: 398,
  effective_tickrate: 39.8,
  tick: summary(92),
  interval: summary(95),
  input_latency: summary(30),
  over_budget_ticks: 10,
  spans: [{ label: "sim.farming", calls: 400, total_ms: 900, self_ms: 900, max_ms: 92 }],
  counters: { "terrain.chunksGenerated": 11 },
  heaviest_ticks: [
    {
      server_tick: 1200,
      started_at_ms: 1_700_000_005_000,
      duration_ms: 92,
      interval_ms: 25,
      spans: [{ label: "sim.farming", calls: 1, total_ms: 90, self_ms: 90, max_ms: 90 }],
      counters: {},
    },
  ],
  world: { players: 1, mobs: 8, projectiles: 0, dropped_items: 0, chunks: 4128, terrains: 6251, blocks: 120339, growing_blocks: 186 },
};

function perfContext(
  answer: () => Promise<QueryServerPerformanceResponse>,
): IChatCommandContext & { systemMessages: string[] } {
  const systemMessages: string[] = [];
  return {
    systemMessages,
    connection: { queryServerPerformance: answer } as unknown as GameServerConnection,
    uid: crypto.randomUUID(),
    isAdmin: true,
    addSystemMessage: (text: string): void => {
      systemMessages.push(text);
    },
    addCommandHelp: (): void => {},
    clearHistory: (): void => {},
    disconnect: (): void => {},
  };
}

describe("/perf", () => {
  test("prints each world's tick summary and its heaviest tick", async () => {
    const info = console.info;
    console.info = () => {};
    try {
      const context = perfContext(async () => ({
        ok: true,
        report: { generated_at_ms: 1_700_000_010_000, main: null, worlds: [WORLD_REPORT] },
      }));
      runChatCommand("/perf", context);
      await flush();
      const text = context.systemMessages.join("\n");
      expect(text).toContain("[lorahworld] 39.8 ticks/s (target 40)");
      expect(text).toContain("10 over the 25ms budget");
      expect(text).toContain("heaviest tick 1200: 92ms — sim.farming 90ms");
    } finally {
      console.info = info;
    }
  });

  test("prints the server's refusal", async () => {
    const context = perfContext(async () => ({ ok: false, reason: "Only admins can read the server's performance report." }));
    runChatCommand("/perf", context);
    await flush();
    expect(context.systemMessages).toEqual([
      "Could not read the performance report: Only admins can read the server's performance report.",
    ]);
  });
});
