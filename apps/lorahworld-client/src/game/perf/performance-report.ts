// performance-report.ts
//
// Read-outs of a FrameProfiler: the compact snapshot the overlay polls a few
// times a second, and the full JSON report the debug handle and the
// overlay's "copy report" hand to whoever is digging into a hitch. Pure.

import type { FrameProfiler } from "./FrameProfiler";
import type { IFrameRingSample } from "./frame-ring";
import {
  summarizeFrameIntervals,
  type IFrameIntervalSummary,
} from "./frame-stats";
import type {
  IFrameWorkSample,
  ILongFrameRecord,
  ILongTaskAttribution,
} from "./long-frame-log";
import type { IProfilerWindowSummary } from "./profiler-window";
import type { ISpanStat } from "./span-stat-table";

/** Frames drawn in the overlay's frame-time graph. */
export const SNAPSHOT_GRAPH_FRAMES = 240 as const satisfies number;

export interface IFrameProfilerSnapshot {
  frame: number;
  long_frame_threshold_ms: number;
  /** Over every frame still in the ring (the last ~20 s at 60 fps). */
  summary: IFrameIntervalSummary;
  /** The newest intervals, oldest first, for the graph. */
  recent_intervals: Float32Array;
  /** The last completed window (≈ the last second). */
  window: IProfilerWindowSummary | null;
  last_work: IFrameWorkSample | null;
  long_frames_total: number;
  long_frames: ILongFrameRecord[];
  context: Record<string, unknown>;
}

export function takeFrameProfilerSnapshot(
  profiler: FrameProfiler,
  context: Record<string, unknown>,
  long_frame_limit: number = 4,
): IFrameProfilerSnapshot {
  return {
    frame: profiler.currentFrame,
    long_frame_threshold_ms: profiler.longFrameThresholdMs,
    summary: summarizeFrameIntervals(profiler.ring.recentIntervals()),
    recent_intervals: profiler.ring.recentIntervals(SNAPSHOT_GRAPH_FRAMES),
    window: profiler.lastWindow,
    last_work: profiler.lastWork,
    long_frames_total: profiler.longFramesTotal,
    long_frames: profiler.longFrames.recent(long_frame_limit),
    context,
  };
}

export interface IPerformanceReport {
  /** ISO wall-clock time the report was taken. */
  generated_at: string;
  /** Milliseconds of data since the profiler was last reset. */
  recorded_ms: number;
  frames: IFrameIntervalSummary;
  long_frame_threshold_ms: number;
  long_frames_total: number;
  last_window: IProfilerWindowSummary | null;
  /** Heaviest spans since the reset: where the main thread's time went. */
  span_totals: ISpanStat[];
  event_totals: { label: string; count: number }[];
  long_frames: ILongFrameRecord[];
  long_tasks: ILongTaskAttribution[];
  /** Per-frame samples, oldest first (NaN = not measured). */
  recent_frames: IFrameRingSample[];
  context: Record<string, unknown>;
}

export function buildPerformanceReport(
  profiler: FrameProfiler,
  context: Record<string, unknown>,
  generated_at: Date,
  recent_frame_count: number = 600,
): IPerformanceReport {
  return {
    generated_at: generated_at.toISOString(),
    recorded_ms: profiler.clock() - profiler.resetAt,
    frames: summarizeFrameIntervals(profiler.ring.recentIntervals()),
    long_frame_threshold_ms: profiler.longFrameThresholdMs,
    long_frames_total: profiler.longFramesTotal,
    last_window: profiler.lastWindow,
    span_totals: profiler.totals.sorted(40),
    event_totals: profiler.totalEvents.sorted(40),
    long_frames: profiler.longFrames.recent(),
    long_tasks: profiler.longFrames.recentLongTasks(),
    recent_frames: profiler.ring.recentSamples(recent_frame_count),
    context,
  };
}

/**
 * JSON for the report: NaN (an unmeasured value) becomes null, and
 * numbers are rounded to 0.01 so a pasted report stays readable.
 */
export function stringifyPerformanceReport(report: IPerformanceReport): string {
  return JSON.stringify(
    report,
    (_key: string, value: unknown): unknown => {
      if (typeof value !== "number") {
        return value;
      }
      if (!Number.isFinite(value)) {
        return null;
      }
      return Math.round(value * 100) / 100;
    },
    2,
  );
}
