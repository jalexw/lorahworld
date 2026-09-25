import { describe, expect, it } from "bun:test";
import { createIdleCoalescer, scheduleIdleTask, type IIdleScheduler } from "./scheduleIdleTask";

/** A scheduler whose callbacks run only when the test flushes them. */
function manualScheduler(withIdle: boolean): IIdleScheduler & { flush: () => void; pending: () => number } {
  let next = 1;
  const queued = new Map<number, () => void>();
  const add = (callback: () => void): number => {
    const handle = next++;
    queued.set(handle, callback);
    return handle;
  };
  return {
    requestIdleCallback: withIdle ? (callback) => add(callback) : undefined,
    cancelIdleCallback: withIdle ? (handle) => void queued.delete(handle) : undefined,
    setTimeout: (callback) => add(callback),
    clearTimeout: (handle) => void queued.delete(handle as number),
    flush: () => {
      const callbacks = [...queued.values()];
      queued.clear();
      for (const callback of callbacks) callback();
    },
    pending: () => queued.size,
  };
}

describe("scheduleIdleTask", () => {
  for (const withIdle of [true, false]) {
    it(`runs the task later, once (${withIdle ? "requestIdleCallback" : "timeout fallback"})`, () => {
      const scheduler = manualScheduler(withIdle);
      let runs = 0;
      scheduleIdleTask(() => runs++, 500, scheduler);
      expect(runs).toBe(0);
      scheduler.flush();
      scheduler.flush();
      expect(runs).toBe(1);
    });

    it(`can be cancelled before it runs (${withIdle ? "requestIdleCallback" : "timeout fallback"})`, () => {
      const scheduler = manualScheduler(withIdle);
      let runs = 0;
      const cancel = scheduleIdleTask(() => runs++, 500, scheduler);
      cancel();
      expect(scheduler.pending()).toBe(0);
      scheduler.flush();
      expect(runs).toBe(0);
    });
  }
});

describe("createIdleCoalescer", () => {
  it("folds a burst of requests into one run, and runs again for a later request", () => {
    const scheduler = manualScheduler(true);
    let runs = 0;
    const coalescer = createIdleCoalescer(() => runs++, 500, scheduler);
    coalescer.request();
    coalescer.request();
    coalescer.request();
    expect(scheduler.pending()).toBe(1);
    scheduler.flush();
    expect(runs).toBe(1);
    coalescer.request();
    scheduler.flush();
    expect(runs).toBe(2);
  });

  it("drops a pending run on cancel", () => {
    const scheduler = manualScheduler(true);
    let runs = 0;
    const coalescer = createIdleCoalescer(() => runs++, 500, scheduler);
    coalescer.request();
    coalescer.cancel();
    scheduler.flush();
    expect(runs).toBe(0);
  });
});
