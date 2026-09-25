import { describe, expect, it } from "bun:test";
import { FrameProfiler } from "./FrameProfiler";
import { instrumentSocketEventDispatch } from "./socket-event-profiling";

describe("instrumentSocketEventDispatch", () => {
  function setup() {
    let now = 0;
    const profiler = new FrameProfiler({ now: () => now });
    const microtasks: (() => void)[] = [];
    const received: unknown[][] = [];
    const socket = {
      emitEvent(args: unknown[]): void {
        received.push(args);
        now += 3; // the handlers
        microtasks.push((): void => {
          now += 7; // React's flush, queued by a store update in a handler
        });
      },
    };
    const restore = instrumentSocketEventDispatch(socket, profiler, (callback) =>
      microtasks.push(callback),
    );
    const drainMicrotasks = (): void => {
      while (microtasks.length > 0) microtasks.shift()!();
    };
    return { profiler, socket, received, restore, drainMicrotasks };
  }

  it("still delivers every event to its handlers", () => {
    const { socket, received } = setup();
    socket.emitEvent(["terrainLoaded", { chunks: [] }]);
    expect(received).toEqual([["terrainLoaded", { chunks: [] }]]);
  });

  it("times the handlers and the re-render they trigger separately", () => {
    const { profiler, socket, drainMicrotasks } = setup();
    socket.emitEvent(["terrainLoaded", {}]);
    drainMicrotasks();
    const totals = profiler.totals.sorted();
    expect(totals).toContainEqual({ label: "socket.terrainLoaded", ms: 3, count: 1, max_ms: 3 });
    expect(totals).toContainEqual({
      label: "socket.terrainLoaded.commit",
      ms: 7,
      count: 1,
      max_ms: 7,
    });
    expect(profiler.totalEvents.sorted()).toEqual([{ label: "socket.terrainLoaded", count: 1 }]);
    // Both halves are top level, and nothing is left open.
    expect(profiler.spanDepth).toBe(0);
  });

  it("restores the original dispatch", () => {
    const { socket, restore } = setup();
    const instrumented = socket.emitEvent;
    restore();
    expect(socket.emitEvent).not.toBe(instrumented);
  });

  it("leaves a socket without emitEvent alone", () => {
    const profiler = new FrameProfiler();
    const socket = {};
    instrumentSocketEventDispatch(socket, profiler)();
    expect(socket).toEqual({});
  });
});
