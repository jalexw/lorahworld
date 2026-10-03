// perf-sink.ts
//
// A profiling hook for shared game code. The shared simulation and terrain
// code runs inside the server's world workers (and the client), each of
// which keeps its own profiler; code here marks the expensive work it does
// with `measurePerfSpan` / `countPerfEvent`, and whichever profiler the
// thread installed with `setPerfSink` records it. With no sink installed
// (tests, tools) a span is just a call of the function — no clock reads,
// nothing allocated.
//
// The sink is per thread (module state), which matches the server: one world
// worker per world, each installing its own tick profiler.

/** What records the spans and counts shared code reports. */
export interface IPerfSink {
  /** Run `fn`, recording how long it took under `label`; returns its result. */
  measure<T>(label: string, fn: () => T): T;
  /** Count `n` occurrences of something cheap but telling (chunks generated, cache misses). */
  count(label: string, n: number): void;
}

let installedSink: IPerfSink | null = null;

/** Install the thread's profiler (or `null` to stop recording). */
export function setPerfSink(sink: IPerfSink | null): void {
  installedSink = sink;
}

/** The thread's installed profiler, if any. */
export function getPerfSink(): IPerfSink | null {
  return installedSink;
}

/**
 * Run `fn` as a measured span named `label` (`area.thing`, e.g.
 * `collision.rebuild`). Spans nest; the profiler attributes each span's own
 * time separately from the spans inside it. Measure a loop, not each
 * iteration of a tight one.
 */
export function measurePerfSpan<T>(label: string, fn: () => T): T {
  return installedSink ? installedSink.measure(label, fn) : fn();
}

/** Count `n` (default 1) occurrences of `label`. */
export function countPerfEvent(label: string, n: number = 1): void {
  installedSink?.count(label, n);
}
