// socket-event-profiling.ts
//
// Times every server→client Socket.IO event on the client, per event name,
// without touching the individual handlers. socket.io-client dispatches an
// incoming event through `socket.emitEvent(args)`, synchronously calling
// every listener, so wrapping that one method on the socket instance times
// all of an event's handlers together (`socket.<event>`).
//
// The expensive part of an event is often not the handler but the React
// render it causes: a zustand store update schedules React's synchronous
// re-render as a microtask, queued while the handler runs. A microtask the
// wrapper queues *after* the handler returns therefore runs after React's
// flush (commit, layout effects and all), so the gap is recorded as
// `socket.<event>.commit` — the re-render the event triggered.

import type { FrameProfiler } from "./FrameProfiler";

/** The part of a socket.io-client Socket the wrapper patches. */
export interface IEventDispatchingSocket {
  emitEvent?: (args: unknown[]) => void;
}

/**
 * Wrap the socket's event dispatch. Returns a function restoring the
 * original. A socket without `emitEvent` (a different client version) is
 * left untouched.
 */
export function instrumentSocketEventDispatch(
  socket: IEventDispatchingSocket,
  profiler: FrameProfiler,
  queueMicrotaskFn: (callback: () => void) => void = queueMicrotask,
): () => void {
  const original = socket.emitEvent;
  if (typeof original !== "function") {
    return (): void => {};
  }

  const instrumented = function (this: unknown, args: unknown[]): void {
    const name: string = typeof args[0] === "string" ? args[0] : "unknown";
    const label = `socket.${name}`;
    profiler.countEvent(label);
    const outermost: boolean = profiler.spanDepth === 0;
    const started_at = profiler.beginSpan();
    try {
      original.call(this, args);
    } finally {
      const handler_end = profiler.clock();
      profiler.recordSpan(label, handler_end - started_at, outermost);
      // The span stays open (its depth held) until the microtask, so spans
      // measured inside React's flush count as nested in the commit.
      queueMicrotaskFn((): void => {
        profiler.endSpan(`${label}.commit`, handler_end);
      });
    }
  };

  socket.emitEvent = instrumented;
  return (): void => {
    if (socket.emitEvent === instrumented) {
      socket.emitEvent = original;
    }
  };
}
