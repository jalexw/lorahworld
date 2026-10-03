import { describe, expect, test } from "bun:test";
import { summarizeDurations } from "./duration-summary";
import { SpanRecorder } from "./span-recorder";
import { SlowTickWarningLimiter, describeSlowTick } from "./slow-tick-warnings";
import { MainThreadProfiler } from "./MainThreadProfiler";
import { parsePerfReportingConfig } from "@/utils/perf-config";

describe("summarizeDurations", () => {
  test("nearest-rank percentiles", () => {
    const values = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(summarizeDurations(values)).toEqual({
      count: 100,
      mean_ms: 50.5,
      p50_ms: 50,
      p95_ms: 95,
      p99_ms: 99,
      max_ms: 100,
    });
  });

  test("empty windows report zeros", () => {
    expect(summarizeDurations([]).count).toBe(0);
    expect(summarizeDurations([]).max_ms).toBe(0);
  });
});

describe("SpanRecorder", () => {
  test("reports the span even when the measured function throws", () => {
    let clock = 0;
    const spans: [string, number, number][] = [];
    const recorder = new SpanRecorder(
      () => clock,
      (label, total, self) => spans.push([label, total, self]),
      () => {},
    );
    expect(() =>
      recorder.measure("outer", () =>
        recorder.measure("inner", () => {
          clock += 4;
          throw new Error("boom");
        }),
      ),
    ).toThrow("boom");
    expect(spans).toEqual([
      ["inner", 4, 4],
      ["outer", 4, 0],
    ]);
    expect(recorder.depth).toBe(0);
  });
});

describe("SlowTickWarningLimiter", () => {
  test("warns at most once an interval, counting what it held back", () => {
    let clock = 0;
    const limiter = new SlowTickWarningLimiter(10_000, () => clock);
    expect(limiter.offer()).toEqual({ warn: true, suppressed: 0 });
    clock += 1000;
    expect(limiter.offer().warn).toBe(false);
    expect(limiter.offer().warn).toBe(false);
    clock += 10_000;
    expect(limiter.offer()).toEqual({ warn: true, suppressed: 2 });
  });

  test("names the heaviest spans and the counters", () => {
    const line = describeSlowTick(
      "lorahworld",
      {
        server_tick: 120,
        started_at_ms: 0,
        duration_ms: 48.2,
        interval_ms: 25,
        spans: [
          { label: "tick.simulate", calls: 1, total_ms: 47, self_ms: 0.5, max_ms: 47 },
          { label: "sim.farming", calls: 1, total_ms: 46.5, self_ms: 46.5, max_ms: 46.5 },
        ],
        counters: { "terrain.chunksGenerated": 0 },
      },
      25,
      3,
    );
    expect(line).toContain("Tick 120 took 48.2ms");
    expect(line.indexOf("sim.farming")).toBeLessThan(line.indexOf("tick.simulate"));
    expect(line).toContain("+3 more slow ticks");
  });
});

describe("MainThreadProfiler", () => {
  test("summarizes lag, spans and live counts per window", () => {
    let clock = 0;
    const profiler = new MainThreadProfiler({
      now: () => clock,
      wallClock: () => clock,
      countSockets: () => 3,
      countPendingWrites: () => 7,
    });
    profiler.measure("relay.terrainLoaded", () => {
      clock += 12;
    });
    profiler.recordEventLoopLag(2);
    profiler.recordEventLoopLag(11);
    const report = profiler.closeWindow();
    expect(report.event_loop_lag.max_ms).toBe(11);
    expect(report.spans[0]).toMatchObject({ label: "relay.terrainLoaded", total_ms: 12 });
    expect(report.sockets).toBe(3);
    expect(report.pending_writes).toBe(7);
    expect(profiler.closeWindow().spans).toEqual([]);
  });
});

describe("parsePerfReportingConfig", () => {
  test("defaults to 10 s windows without logging every one", () => {
    expect(parsePerfReportingConfig({})).toMatchObject({
      report_interval_ms: 10_000,
      log_reports: false,
    });
  });

  test("reads the window length and the logging flag", () => {
    expect(
      parsePerfReportingConfig({ PERF_REPORT_INTERVAL_SECONDS: "5", PERF_LOG_REPORTS: "true" }),
    ).toMatchObject({ report_interval_ms: 5_000, log_reports: true });
  });

  test("refuses a nonsense window", () => {
    expect(() => parsePerfReportingConfig({ PERF_REPORT_INTERVAL_SECONDS: "0" })).toThrow(
      /PERF_REPORT_INTERVAL_SECONDS/,
    );
  });
});
