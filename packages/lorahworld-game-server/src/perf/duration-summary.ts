// duration-summary.ts
//
// Percentiles of a window's durations (nearest rank), for the reports.

import type { PerfDurationSummary } from "@lorahworld/common/Perf";

export const EMPTY_DURATION_SUMMARY: PerfDurationSummary = Object.freeze({
  count: 0,
  mean_ms: 0,
  p50_ms: 0,
  p95_ms: 0,
  p99_ms: 0,
  max_ms: 0,
});

/** Round to 0.01 ms: plenty for a report, and it keeps the JSON short. */
export function roundMs(value: number): number {
  return Math.round(Math.max(0, value) * 100) / 100;
}

export function summarizeDurations(values: readonly number[]): PerfDurationSummary {
  if (values.length === 0) {
    return { ...EMPTY_DURATION_SUMMARY };
  }
  const sorted: number[] = [...values].sort((a, b) => a - b);
  const at = (p: number): number =>
    sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)]!;
  let sum = 0;
  for (const value of sorted) {
    sum += value;
  }
  return {
    count: sorted.length,
    mean_ms: roundMs(sum / sorted.length),
    p50_ms: roundMs(at(0.5)),
    p95_ms: roundMs(at(0.95)),
    p99_ms: roundMs(at(0.99)),
    max_ms: roundMs(sorted[sorted.length - 1]!),
  };
}
