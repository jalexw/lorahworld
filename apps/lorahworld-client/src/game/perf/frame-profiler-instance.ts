// frame-profiler-instance.ts
//
// The client's one FrameProfiler and the helpers the rest of the game uses
// to report into it. Recording is always on — it costs a few
// performance.now() calls per frame and allocates nothing per frame — so
// when a hitch happens the evidence is already there by the time someone
// opens the overlay (F3) or asks the debug handle for a report.

import { FrameProfiler } from "./FrameProfiler";
import { PerfContextRegistry } from "./perf-context";
import {
  buildPerformanceReport,
  takeFrameProfilerSnapshot,
  type IFrameProfilerSnapshot,
  type IPerformanceReport,
} from "./performance-report";

let profiler: FrameProfiler | null = null;
const contextRegistry = new PerfContextRegistry();

export function getFrameProfiler(): FrameProfiler {
  if (!profiler) {
    profiler = new FrameProfiler();
  }
  return profiler;
}

/**
 * Time `fn` under `label`. Measurements nest: only the outermost one counts
 * toward a long frame's attributed time, but every label is reported.
 */
export function measurePerf<T>(label: string, fn: () => T): T {
  const p = getFrameProfiler();
  const started_at = p.beginSpan();
  try {
    return fn();
  } finally {
    p.endSpan(label, started_at);
  }
}

/**
 * Record work measured off the main thread (a worker's build time): it is
 * reported under `label` but never blamed for a dropped frame — the frame
 * did not wait for it.
 */
export function recordOffThreadPerf(label: string, ms: number): void {
  getFrameProfiler().recordSpan(label, ms, false);
}

/** Count an occurrence (a socket event, a rebuild) without timing it. */
export function countPerfEvent(label: string, count: number = 1): void {
  getFrameProfiler().countEvent(label, count);
}

/** Register a context provider for snapshots and reports; returns its unregister function. */
export function registerPerfContext(key: string, provider: () => unknown): () => void {
  return contextRegistry.register(key, provider);
}

/** Every registered provider's current value (walks the scene; not per frame). */
export function collectPerfContext(): Record<string, unknown> {
  return contextRegistry.collect();
}

/** A snapshot, read against `context` (freshly collected when omitted). */
export function getFrameProfilerSnapshot(
  context: Record<string, unknown> = collectPerfContext(),
): IFrameProfilerSnapshot {
  return takeFrameProfilerSnapshot(getFrameProfiler(), context);
}

export function getPerformanceReport(): IPerformanceReport {
  return buildPerformanceReport(getFrameProfiler(), contextRegistry.collect(), new Date());
}

export function resetFrameProfiler(): void {
  getFrameProfiler().reset();
}
