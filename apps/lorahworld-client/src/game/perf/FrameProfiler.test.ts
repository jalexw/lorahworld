import { describe, expect, it } from "bun:test";
import { FrameProfiler } from "./FrameProfiler";
import type { IFrameWorkSample } from "./long-frame-log";

/** A profiler on a hand-driven clock. */
function makeProfiler(options: { window_ms?: number } = {}) {
  let now = 0;
  const profiler = new FrameProfiler({ now: () => now, ring_capacity: 600, ...options });
  return {
    profiler,
    setNow: (t: number) => {
      now = t;
    },
    /** Measure a span of `ms` starting at the current time. */
    span: (label: string, ms: number) => {
      const started = profiler.beginSpan();
      now += ms;
      profiler.endSpan(label, started);
    },
    advance: (ms: number) => {
      now += ms;
    },
    get now() {
      return now;
    },
  };
}

function work(callbacks: number, render: number, programs = 0): IFrameWorkSample {
  return {
    frame_callbacks_ms: callbacks,
    render_ms: render,
    draw_calls: 100,
    triangles: 1000,
    programs_compiled: programs,
    geometries: 10,
    textures: 2,
  };
}

/** Run `count` steady frames of `interval` ms, each with a little R3F work. */
function steadyFrames(h: ReturnType<typeof makeProfiler>, count: number, interval: number): void {
  for (let i = 0; i < count; i++) {
    h.profiler.beginFrame(h.now);
    h.profiler.enterFrameWork();
    h.profiler.exitFrameWork(work(1, 2));
    h.advance(interval);
  }
}

describe("FrameProfiler", () => {
  it("records steady frames without flagging any", () => {
    const h = makeProfiler();
    steadyFrames(h, 120, 1000 / 60);
    h.profiler.beginFrame(h.now);
    expect(h.profiler.ring.length).toBe(120);
    expect(h.profiler.longFramesTotal).toBe(0);
    expect(h.profiler.lastWork?.render_ms).toBe(2);
  });

  it("flags a dropped frame and blames the work that ran while it was on screen", () => {
    const h = makeProfiler();
    steadyFrames(h, 120, 1000 / 60);
    // The frame that drops: its own work, then a socket event and its commit.
    h.profiler.beginFrame(h.now);
    h.profiler.enterFrameWork();
    h.advance(3);
    h.profiler.exitFrameWork(work(1, 2, 3));
    h.span("socket.terrainLoaded.commit", 40);
    h.profiler.countEvent("socket.terrainLoaded");
    h.advance(20);
    h.profiler.beginFrame(h.now);

    expect(h.profiler.longFramesTotal).toBe(1);
    const [record] = h.profiler.longFrames.recent();
    expect(record!.interval_ms).toBeCloseTo(63, 6);
    expect(record!.spans.map((s) => s.label)).toEqual(["socket.terrainLoaded.commit"]);
    expect(record!.events).toEqual([{ label: "socket.terrainLoaded", count: 1 }]);
    expect(record!.work?.programs_compiled).toBe(3);
    // 63 ms on screen − 3 ms frame work − 40 ms span
    expect(record!.unattributed_ms).toBeCloseTo(20, 6);
  });

  it("counts only the outermost of nested spans toward attributed time", () => {
    const h = makeProfiler();
    steadyFrames(h, 120, 1000 / 60);
    h.profiler.beginFrame(h.now);
    const outer = h.profiler.beginSpan();
    h.span("blocks.writeInstances", 10);
    h.advance(5);
    h.profiler.endSpan("socket.terrainLoaded", outer);
    h.advance(45);
    h.profiler.beginFrame(h.now);
    const [record] = h.profiler.longFrames.recent();
    expect(record!.unattributed_ms).toBeCloseTo(45, 6);
    expect(record!.spans.map((s) => s.label).sort()).toEqual([
      "blocks.writeInstances",
      "socket.terrainLoaded",
    ]);
  });

  it("derives the long-frame threshold from the typical frame", () => {
    const h = makeProfiler();
    steadyFrames(h, 240, 1000 / 30);
    // A 40 ms frame is normal at 30 fps...
    h.profiler.beginFrame(h.now);
    h.advance(40);
    h.profiler.beginFrame(h.now);
    expect(h.profiler.longFramesTotal).toBe(0);
    expect(h.profiler.longFrameThresholdMs).toBeCloseTo((1000 / 30) * 1.7, 3);
    // ...a 70 ms one is not.
    h.advance(70);
    h.profiler.beginFrame(h.now);
    expect(h.profiler.longFramesTotal).toBe(1);
  });

  it("does not count the gap while the tab was hidden", () => {
    const h = makeProfiler();
    steadyFrames(h, 10, 16);
    h.profiler.pause();
    h.advance(5000);
    h.profiler.beginFrame(h.now);
    expect(h.profiler.longFramesTotal).toBe(0);
    expect(Math.max(...h.profiler.ring.recentIntervals())).toBe(16);
  });

  it("summarizes each one-second window", () => {
    const h = makeProfiler({ window_ms: 1000 });
    steadyFrames(h, 70, 1000 / 60);
    h.span("physics.groundSampler", 4);
    steadyFrames(h, 1, 1000 / 60);
    h.profiler.beginFrame(h.now);
    const window = h.profiler.lastWindow;
    expect(window).not.toBeNull();
    expect(window!.fps).toBeCloseTo(60, 0);
    expect(window!.avg_render_ms).toBe(2);
  });

  it("attaches late GPU timings and browser long tasks to the frames they belong to", () => {
    const h = makeProfiler();
    steadyFrames(h, 120, 1000 / 60);
    h.profiler.beginFrame(h.now);
    const frame = h.profiler.currentFrame;
    const start = h.now;
    h.advance(80);
    h.profiler.beginFrame(h.now);
    h.profiler.recordGpuTime(frame, 12);
    h.profiler.attachLongTask({
      kind: "long-animation-frame",
      start_ms: start + 5,
      duration_ms: 70,
      blocking_ms: 20,
      render_start_offset_ms: 60,
      scripts: [],
    });
    const [record] = h.profiler.longFrames.recent();
    expect(record!.gpu_ms).toBe(12);
    expect(record!.long_tasks).toHaveLength(1);
    expect(h.profiler.totalEvents.sorted()).toContainEqual({
      label: "browser.long-animation-frame",
      count: 1,
    });
  });

  it("forgets everything on reset", () => {
    const h = makeProfiler();
    steadyFrames(h, 120, 1000 / 60);
    h.span("x", 1);
    h.profiler.reset();
    expect(h.profiler.ring.length).toBe(0);
    expect(h.profiler.totals.size).toBe(0);
    expect(h.profiler.lastWork).toBeNull();
  });
});
