import { describe, expect, test } from "bun:test";
import type { HeavyTickRecord, WorldPerfContext, WorldPerfReport } from "@lorahworld/common/Perf";
import { TickProfiler } from "./TickProfiler";

const WORLD: WorldPerfContext = {
  players: 1,
  mobs: 2,
  projectiles: 0,
  dropped_items: 0,
  chunks: 121,
  terrains: 400,
  blocks: 3000,
  growing_blocks: 4,
};

/** A profiler on a hand-wound clock, 40 Hz, reporting every second. */
function harness(window_ms = 1000) {
  let clock = 0;
  const reports: WorldPerfReport[] = [];
  const slow: HeavyTickRecord[] = [];
  const profiler = new TickProfiler({
    world_id: "w",
    tickrate: 40,
    window_ms,
    now: () => clock,
    wallClock: () => 1_000_000 + clock,
    onReport: (report) => reports.push(report),
    onSlowTick: (tick) => slow.push(tick),
  });
  const advance = (ms: number): void => {
    clock += ms;
  };
  /** One tick at the current time: `work` advances the clock inside it. */
  const tick = (server_tick: number, work: () => void = () => {}): void => {
    profiler.beginTick(server_tick);
    profiler.measure("tick", work);
    profiler.endTick(() => WORLD);
  };
  return { profiler, reports, slow, advance, tick, now: () => clock };
}

describe("TickProfiler", () => {
  test("attributes nested spans by self time", () => {
    const h = harness();
    h.tick(1, () => {
      h.advance(1);
      h.profiler.measure("tick.simulate", () => {
        h.advance(2);
        h.profiler.measure("collision.rebuild", () => h.advance(30));
      });
      h.profiler.count("terrain.chunksGenerated", 11);
    });
    expect(h.slow).toHaveLength(1);
    const [record] = h.slow;
    expect(record!.duration_ms).toBe(33);
    const self = Object.fromEntries(record!.spans.map((s) => [s.label, s.self_ms]));
    expect(self).toEqual({ "collision.rebuild": 30, "tick.simulate": 2, tick: 1 });
    expect(record!.spans[0]!.label).toBe("collision.rebuild");
    const total = Object.fromEntries(record!.spans.map((s) => [s.label, s.total_ms]));
    expect(total["tick.simulate"]).toBe(32);
    expect(record!.counters).toEqual({ "terrain.chunksGenerated": 11 });
  });

  test("closes a window with tick, interval and pace statistics", () => {
    const h = harness(1000);
    for (let n = 0; n < 40; n++) {
      h.tick(n, () => h.advance(n === 20 ? 60 : 1));
      h.advance(24);
    }
    expect(h.reports).toHaveLength(1);
    const report = h.reports[0]!;
    expect(report.world_id).toBe("w");
    expect(report.budget_ms).toBe(25);
    // The window closes at the end of the first tick past its length: the
    // slow tick pushed every later start back, so that is the 39th
    expect(report.ticks).toBe(39);
    expect(report.over_budget_ticks).toBe(1);
    expect(report.tick.max_ms).toBe(60);
    expect(report.tick.p50_ms).toBe(1);
    // A tick starts every 25 ms except right after the slow one
    expect(report.interval.p50_ms).toBe(25);
    expect(report.interval.max_ms).toBe(84);
    expect(report.heaviest_ticks[0]!.server_tick).toBe(20);
    expect(report.heaviest_ticks[0]!.interval_ms).toBe(25);
    expect(report.heaviest_ticks.length).toBeLessThanOrEqual(5);
    expect(report.world).toEqual(WORLD);
    expect(report.spans.find((s) => s.label === "tick")!.calls).toBe(39);
    expect(report.effective_tickrate).toBeGreaterThan(38);
  });

  test("starts every window afresh", () => {
    const h = harness(100);
    for (let n = 0; n < 12; n++) {
      h.tick(n, () => h.advance(n < 4 ? 40 : 1));
      h.advance(24);
    }
    expect(h.reports.length).toBeGreaterThanOrEqual(2);
    const last = h.reports[h.reports.length - 1]!;
    expect(last.over_budget_ticks).toBe(0);
    expect(last.tick.max_ms).toBe(1);
  });

  test("ages movement inputs from their main-thread receipt to the tick that takes them", () => {
    const h = harness(1000);
    h.tick(0);
    const receivedAt = 1_000_000 + h.now();
    h.profiler.noteInputReceived(receivedAt);
    h.advance(7);
    h.profiler.noteInputReceived(1_000_000 + h.now());
    h.advance(18);
    h.tick(1);
    h.advance(1000);
    h.tick(2);
    const report = h.reports[0]!;
    expect(report.input_latency.count).toBe(2);
    expect(report.input_latency.max_ms).toBe(25);
    expect(report.input_latency.p50_ms).toBe(18);
  });

  test("spans outside a tick count toward the window only", () => {
    const h = harness(1000);
    h.profiler.measure("between", () => h.advance(5));
    h.tick(0, () => h.advance(30));
    expect(h.slow[0]!.spans.map((s) => s.label)).toEqual(["tick"]);
    h.advance(1000);
    h.tick(1);
    expect(h.reports[0]!.spans.map((s) => s.label)).toContain("between");
  });
});
