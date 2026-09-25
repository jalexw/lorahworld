// FrameProfiler.ts
//
// Records frame pacing and attributes dropped frames to the work that ran
// while they were on screen. A frame's *interval* runs from its rAF
// timestamp to the next frame's: a long interval is a dropped frame, and
// whatever ran inside it — the R3F loop's own work, socket handlers and the
// React commits they trigger, instrumented spans, browser long tasks — is
// what delayed the next frame. Pure: the clock is injected, nothing here
// touches the DOM or three.js (see FrameProfilerProbe for the wiring).

import { FrameRing } from "./frame-ring";
import { LongFrameThreshold } from "./long-frame-threshold";
import {
  LongFrameLog,
  type IFrameWorkSample,
  type ILongTaskAttribution,
} from "./long-frame-log";
import { ProfilerWindow, type IProfilerWindowSummary } from "./profiler-window";
import { EventCountTable, SpanStatTable } from "./span-stat-table";

export interface IFrameProfilerOptions {
  /** Frames kept for percentiles and the graph. */
  ring_capacity?: number;
  /** Length of the rolling "last second" window, ms. */
  window_ms?: number;
  long_frame_capacity?: number;
  /** The span clock (performance.now in the browser). */
  now?: () => number;
}

export class FrameProfiler {
  public readonly ring: FrameRing;
  public readonly longFrames: LongFrameLog;
  /** Everything since the last reset. */
  public readonly totals = new SpanStatTable();
  public readonly totalEvents = new EventCountTable();
  private readonly now: () => number;
  private readonly window_ms: number;

  private frame = 0;
  private open_start: number | null = null;
  private open_work: IFrameWorkSample | null = null;
  private last_work: IFrameWorkSample | null = null;
  private readonly interval_spans = new SpanStatTable();
  private readonly interval_events = new EventCountTable();
  private interval_top_level_ms = 0;
  /** Nesting depth of open measurements; only depth-0 ones count toward attributed time. */
  private depth = 0;

  private readonly threshold: LongFrameThreshold;
  private window_start: number | null = null;
  private readonly window = new ProfilerWindow();
  private last_window: IProfilerWindowSummary | null = null;
  private long_frames_total = 0;
  private reset_at: number;

  public constructor(options: IFrameProfilerOptions = {}) {
    this.ring = new FrameRing(options.ring_capacity ?? 1200);
    this.threshold = new LongFrameThreshold(this.ring);
    this.longFrames = new LongFrameLog(options.long_frame_capacity ?? 50);
    this.window_ms = options.window_ms ?? 1000;
    this.now = options.now ?? ((): number => performance.now());
    this.reset_at = this.now();
  }

  /** Current frame number (increments at every frame start). */
  public get currentFrame(): number {
    return this.frame;
  }

  public get longFrameThresholdMs(): number {
    return this.threshold.ms;
  }

  public get longFramesTotal(): number {
    return this.long_frames_total;
  }

  public get lastWindow(): IProfilerWindowSummary | null {
    return this.last_window;
  }

  /** The most recent frame's R3F work. */
  public get lastWork(): IFrameWorkSample | null {
    return this.last_work;
  }

  public get resetAt(): number {
    return this.reset_at;
  }

  /** Measurements currently open (0 = nothing is being measured). */
  public get spanDepth(): number {
    return this.depth;
  }

  public clock(): number {
    return this.now();
  }

  /** A new frame began (rAF timestamp): close the previous interval, open the next. */
  public beginFrame(timestamp: number): void {
    if (this.open_start !== null && timestamp >= this.open_start) {
      this.closeInterval(timestamp - this.open_start);
    }
    this.frame += 1;
    this.open_start = timestamp;
    this.open_work = null;
    this.interval_spans.clear();
    this.interval_events.clear();
    this.interval_top_level_ms = 0;
    this.rollWindow(timestamp);
  }

  /** Forget the open interval (the tab was hidden: rAF stops, so the gap is not a hitch). */
  public pause(): void {
    this.open_start = null;
    this.open_work = null;
  }

  /** Bracket the R3F loop's own work so spans inside it count as nested. */
  public enterFrameWork(): void {
    this.depth += 1;
  }

  public exitFrameWork(work: IFrameWorkSample): void {
    this.depth = Math.max(0, this.depth - 1);
    this.open_work = work;
    this.last_work = work;
    this.interval_top_level_ms += work.frame_callbacks_ms + work.render_ms;
  }

  /** Start a measurement; pass the result to {@link endSpan}. */
  public beginSpan(): number {
    this.depth += 1;
    return this.now();
  }

  /** Finish a measurement started with {@link beginSpan}; returns its ms. */
  public endSpan(label: string, started_at: number): number {
    const ms = this.now() - started_at;
    this.depth = Math.max(0, this.depth - 1);
    this.recordSpan(label, ms, this.depth === 0);
    return ms;
  }

  /** Record a duration measured elsewhere. */
  public recordSpan(label: string, ms: number, top_level: boolean = this.depth === 0): void {
    this.interval_spans.add(label, ms);
    this.window.spans.add(label, ms);
    this.totals.add(label, ms);
    if (top_level) {
      this.interval_top_level_ms += ms;
    }
  }

  public countEvent(label: string, count: number = 1): void {
    this.interval_events.add(label, count);
    this.window.events.add(label, count);
    this.totalEvents.add(label, count);
  }

  /** A GPU timer query for `frame` resolved. */
  public recordGpuTime(frame: number, gpu_ms: number): void {
    this.ring.setGpuMs(frame, gpu_ms);
    this.longFrames.setGpuMs(frame, gpu_ms);
    this.window.addGpu(gpu_ms);
  }

  public attachLongTask(task: ILongTaskAttribution): void {
    this.longFrames.attachLongTask(task);
    this.countEvent(`browser.${task.kind}`);
  }

  public reset(): void {
    this.ring.clear();
    this.longFrames.clear();
    this.totals.clear();
    this.totalEvents.clear();
    this.window.clear();
    this.last_window = null;
    this.last_work = null;
    this.window_start = null;
    this.long_frames_total = 0;
    this.reset_at = this.now();
  }

  private closeInterval(interval_ms: number): void {
    const work = this.open_work;
    const long = this.threshold.isLong(interval_ms);
    this.ring.push({
      frame: this.frame,
      start_ms: this.open_start ?? 0,
      interval_ms,
      frame_callbacks_ms: work?.frame_callbacks_ms ?? NaN,
      render_ms: work?.render_ms ?? NaN,
      gpu_ms: NaN,
      draw_calls: work?.draw_calls ?? NaN,
      triangles: work?.triangles ?? NaN,
    });
    this.window.addFrame(interval_ms, long, work);
    if (long) {
      this.long_frames_total += 1;
      this.longFrames.push({
        frame: this.frame,
        start_ms: this.open_start ?? 0,
        interval_ms,
        threshold_ms: this.threshold.ms,
        work,
        gpu_ms: null,
        spans: this.interval_spans.sorted(16),
        unattributed_ms: Math.max(0, interval_ms - this.interval_top_level_ms),
        events: this.interval_events.sorted(16),
        long_tasks: [],
      });
    }
    this.threshold.afterFrame();
  }

  private rollWindow(timestamp: number): void {
    if (this.window_start === null) {
      this.window_start = timestamp;
      return;
    }
    const elapsed = timestamp - this.window_start;
    if (elapsed >= this.window_ms) {
      this.last_window = this.window.summarize(elapsed);
      this.window.clear();
      this.window_start = timestamp;
    }
  }
}
