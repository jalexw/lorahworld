import { describe, expect, it } from "bun:test";
import { FrameProfiler } from "./FrameProfiler";
import { PerfContextRegistry } from "./perf-context";
import {
  buildPerformanceReport,
  stringifyPerformanceReport,
  takeFrameProfilerSnapshot,
} from "./performance-report";

function profilerWithFrames(): FrameProfiler {
  let now = 0;
  const profiler = new FrameProfiler({ now: () => now });
  for (let i = 0; i < 30; i++) {
    profiler.beginFrame(now);
    now += 16;
  }
  profiler.beginFrame(now);
  return profiler;
}

describe("performance report", () => {
  it("snapshots the profiler with the collected context", () => {
    const snapshot = takeFrameProfilerSnapshot(profilerWithFrames(), { world: { blocks: 3 } });
    expect(snapshot.summary.count).toBe(30);
    expect(snapshot.recent_intervals.length).toBe(30);
    expect(snapshot.context).toEqual({ world: { blocks: 3 } });
  });

  it("serializes unmeasured values as null and rounds the rest", () => {
    const report = buildPerformanceReport(
      profilerWithFrames(),
      { gpu: { ms: 1 / 3 } },
      new Date("2026-01-01T00:00:00Z"),
    );
    const parsed = JSON.parse(stringifyPerformanceReport(report));
    expect(parsed.generated_at).toBe("2026-01-01T00:00:00.000Z");
    // Frames never ran the R3F loop here, so their render time is NaN.
    expect(parsed.recent_frames[0].render_ms).toBeNull();
    expect(parsed.context.gpu.ms).toBe(0.33);
  });
});

describe("PerfContextRegistry", () => {
  it("collects every provider, reports a throwing one's error, and unregisters", () => {
    const registry = new PerfContextRegistry();
    const unregister = registry.register("a", () => 1);
    registry.register("b", () => {
      throw new Error("boom");
    });
    expect(registry.collect()).toEqual({ a: 1, b: { error: "boom" } });
    unregister();
    expect(Object.keys(registry.collect())).toEqual(["b"]);
  });
});
