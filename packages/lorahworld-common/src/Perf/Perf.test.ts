import { afterEach, describe, expect, test } from "bun:test";
import {
  countPerfEvent,
  formatServerPerfReport,
  measurePerfSpan,
  setPerfSink,
  type IPerfSink,
  type WorldPerfReport,
} from "./index";

afterEach(() => setPerfSink(null));

describe("perf sink", () => {
  test("without a sink a span just runs the function", () => {
    expect(measurePerfSpan("a.b", () => 42)).toBe(42);
    expect(() => countPerfEvent("a.c")).not.toThrow();
  });

  test("an installed sink sees every span and count", () => {
    const seen: string[] = [];
    const sink: IPerfSink = {
      measure: (label, fn) => {
        seen.push(`measure:${label}`);
        return fn();
      },
      count: (label, n) => {
        seen.push(`count:${label}:${n}`);
      },
    };
    setPerfSink(sink);
    expect(measurePerfSpan("collision.rebuild", () => "built")).toBe("built");
    countPerfEvent("terrain.chunksGenerated", 3);
    countPerfEvent("collision.rebuilds");
    expect(seen).toEqual([
      "measure:collision.rebuild",
      "count:terrain.chunksGenerated:3",
      "count:collision.rebuilds:1",
    ]);
  });
});

describe("formatServerPerfReport", () => {
  const summary = { count: 400, mean_ms: 1, p50_ms: 0.4, p95_ms: 2, p99_ms: 60, max_ms: 92 };
  const world: WorldPerfReport = {
    world_id: "lorahworld",
    window_started_at_ms: 0,
    window_ms: 10_000,
    tickrate: 40,
    budget_ms: 25,
    ticks: 384,
    effective_tickrate: 38.4,
    tick: summary,
    interval: summary,
    input_latency: summary,
    over_budget_ticks: 10,
    spans: [
      { label: "tick.simulate", calls: 384, total_ms: 950, self_ms: 20, max_ms: 92 },
      { label: "sim.farming", calls: 384, total_ms: 900, self_ms: 900, max_ms: 90 },
    ],
    counters: { "input.dropped": 24 },
    heaviest_ticks: [],
    world: { players: 1, mobs: 0, projectiles: 0, dropped_items: 0, chunks: 1, terrains: 2, blocks: 3, growing_blocks: 0 },
  };

  test("leads with the pace, then the heaviest work by self time", () => {
    const lines = formatServerPerfReport({ generated_at_ms: 0, main: null, worlds: [world] });
    expect(lines[0]).toContain("[lorahworld] 38.4 ticks/s (target 40)");
    expect(lines[0]).toContain("10 over the 25ms budget");
    expect(lines[2]).toMatch(/^  time by span: sim\.farming 900ms/);
    expect(lines[2]).toContain("input.dropped=24");
  });

  test("says so when no window has closed yet", () => {
    expect(formatServerPerfReport({ generated_at_ms: 0, main: null, worlds: [] })).toEqual([
      "No performance window has completed yet.",
    ]);
  });
});
