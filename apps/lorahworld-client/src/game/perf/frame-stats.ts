// frame-stats.ts
//
// Summary statistics over frame intervals (the time between one rendered
// frame and the next — what the player perceives as smoothness), and the
// rule for calling one of them a dropped ("long") frame. Pure.

export interface IFrameIntervalSummary {
  /** Frames summarized. */
  count: number;
  /** Frames per second over the summarized span (count / total time). */
  fps: number;
  mean_ms: number;
  p50_ms: number;
  p95_ms: number;
  p99_ms: number;
  max_ms: number;
}

export const EMPTY_FRAME_INTERVAL_SUMMARY: IFrameIntervalSummary = {
  count: 0,
  fps: 0,
  mean_ms: 0,
  p50_ms: 0,
  p95_ms: 0,
  p99_ms: 0,
  max_ms: 0,
};

/**
 * The value at fraction `p` (0..1) of an ascending-sorted list, nearest-rank
 * (no interpolation, so a percentile is always a frame that happened).
 */
export function percentileOfSorted(sorted: ArrayLike<number>, p: number): number {
  if (sorted.length === 0) {
    return 0;
  }
  const rank = Math.ceil(Math.min(1, Math.max(0, p)) * sorted.length) - 1;
  return sorted[Math.min(sorted.length - 1, Math.max(0, rank))]!;
}

export function summarizeFrameIntervals(
  intervals: ArrayLike<number>,
): IFrameIntervalSummary {
  const count = intervals.length;
  if (count === 0) {
    return EMPTY_FRAME_INTERVAL_SUMMARY;
  }
  const sorted = Float64Array.from(intervals).sort();
  let total = 0;
  for (let i = 0; i < count; i++) {
    total += sorted[i]!;
  }
  return {
    count,
    fps: total > 0 ? (count * 1000) / total : 0,
    mean_ms: total / count,
    p50_ms: percentileOfSorted(sorted, 0.5),
    p95_ms: percentileOfSorted(sorted, 0.95),
    p99_ms: percentileOfSorted(sorted, 0.99),
    max_ms: sorted[count - 1]!,
  };
}

/**
 * A frame counts as dropped when it took this many times the typical
 * (median) frame: 1.7× catches a single missed vsync at any refresh rate
 * (a missed vsync doubles the interval) without flagging ordinary jitter.
 */
export const LONG_FRAME_MEDIAN_MULTIPLE = 1.7 as const satisfies number;

/**
 * ...and never below this, so a 144 Hz display missing one 7 ms vsync is not
 * reported as a hitch — nobody notices a 14 ms frame.
 */
export const LONG_FRAME_MIN_MS = 20 as const satisfies number;

/** The interval above which a frame is a long (dropped) frame. */
export function longFrameThresholdMs(median_interval_ms: number): number {
  return Math.max(LONG_FRAME_MIN_MS, median_interval_ms * LONG_FRAME_MEDIAN_MULTIPLE);
}
