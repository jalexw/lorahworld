// scheduleIdleTask.ts
//
// Run non-urgent work (a minimap re-raster, dropping far-away chunks) when
// the main thread is idle instead of inside the socket handler or React
// commit that made it necessary — where it would land in the same frame as
// everything else a chunk border crossing triggers. Falls back to a plain
// timeout where requestIdleCallback is missing (Safari).

/** The scheduling primitives, injectable for tests. */
export interface IIdleScheduler {
  requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
  cancelIdleCallback?: (handle: number) => void;
  setTimeout: (callback: () => void, ms: number) => unknown;
  clearTimeout: (handle: unknown) => void;
}

function browserScheduler(): IIdleScheduler {
  const g = globalThis as unknown as IIdleScheduler;
  return {
    requestIdleCallback:
      typeof g.requestIdleCallback === "function" ? g.requestIdleCallback.bind(globalThis) : undefined,
    cancelIdleCallback:
      typeof g.cancelIdleCallback === "function" ? g.cancelIdleCallback.bind(globalThis) : undefined,
    setTimeout: (callback, ms) => globalThis.setTimeout(callback, ms),
    clearTimeout: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
  };
}

/**
 * Run `task` at the next idle moment, at most `timeout_ms` from now. Returns
 * a cancel function (a no-op once the task has run).
 */
export function scheduleIdleTask(
  task: () => void,
  timeout_ms: number = 500,
  scheduler: IIdleScheduler = browserScheduler(),
): () => void {
  let done = false;
  const run = (): void => {
    if (!done) {
      done = true;
      task();
    }
  };
  if (scheduler.requestIdleCallback && scheduler.cancelIdleCallback) {
    const cancelIdle = scheduler.cancelIdleCallback;
    const handle = scheduler.requestIdleCallback(run, { timeout: timeout_ms });
    return (): void => {
      if (!done) {
        done = true;
        cancelIdle(handle);
      }
    };
  }
  const handle = scheduler.setTimeout(run, Math.min(timeout_ms, 100));
  return (): void => {
    if (!done) {
      done = true;
      scheduler.clearTimeout(handle);
    }
  };
}

/**
 * Coalesce repeated requests into one idle run: every `request()` before the
 * pending run fires is folded into it, so a burst of store updates costs one
 * rebuild. `cancel()` drops a pending run.
 */
export function createIdleCoalescer(
  task: () => void,
  timeout_ms: number = 500,
  scheduler?: IIdleScheduler,
): { request: () => void; cancel: () => void } {
  let cancelPending: (() => void) | null = null;
  return {
    request: (): void => {
      if (cancelPending) {
        return;
      }
      cancelPending = scheduleIdleTask(
        (): void => {
          cancelPending = null;
          task();
        },
        timeout_ms,
        scheduler,
      );
    },
    cancel: (): void => {
      cancelPending?.();
      cancelPending = null;
    },
  };
}
