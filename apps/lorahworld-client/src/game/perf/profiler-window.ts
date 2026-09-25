// profiler-window.ts
//
// One rolling window (a second, by default) of frame and span totals — what
// the overlay shows as "the last second". Pure.

import { EventCountTable, SpanStatTable, type ISpanStat } from "./span-stat-table";
import type { IFrameWorkSample } from "./long-frame-log";

export interface IProfilerWindowSummary {
  duration_ms: number;
  frames: number;
  fps: number;
  long_frames: number;
  max_interval_ms: number;
  /** Averages over frames whose R3F work was measured. */
  avg_frame_callbacks_ms: number;
  avg_render_ms: number;
  avg_draw_calls: number;
  avg_triangles: number;
  /** Null until a GPU timer query has resolved in the window. */
  avg_gpu_ms: number | null;
  programs_compiled: number;
  /** Heaviest labels in the window (ms is the window's total). */
  spans: ISpanStat[];
  /** Occurrences in the window (≈ per second at the default window). */
  events: { label: string; count: number }[];
}

export class ProfilerWindow {
  public readonly spans = new SpanStatTable();
  public readonly events = new EventCountTable();
  private frames = 0;
  private long_frames = 0;
  private max_interval_ms = 0;
  private work_frames = 0;
  private callbacks_ms = 0;
  private render_ms = 0;
  private draw_calls = 0;
  private triangles = 0;
  private programs_compiled = 0;
  private gpu_frames = 0;
  private gpu_ms = 0;

  public addFrame(interval_ms: number, long: boolean, work: IFrameWorkSample | null): void {
    this.frames += 1;
    if (long) {
      this.long_frames += 1;
    }
    this.max_interval_ms = Math.max(this.max_interval_ms, interval_ms);
    if (work) {
      this.work_frames += 1;
      this.callbacks_ms += work.frame_callbacks_ms;
      this.render_ms += work.render_ms;
      this.draw_calls += work.draw_calls;
      this.triangles += work.triangles;
      this.programs_compiled += work.programs_compiled;
    }
  }

  public addGpu(gpu_ms: number): void {
    this.gpu_frames += 1;
    this.gpu_ms += gpu_ms;
  }

  public summarize(duration_ms: number, limit: number = 12): IProfilerWindowSummary {
    const perWork = (total: number): number =>
      this.work_frames > 0 ? total / this.work_frames : 0;
    return {
      duration_ms,
      frames: this.frames,
      fps: duration_ms > 0 ? (this.frames * 1000) / duration_ms : 0,
      long_frames: this.long_frames,
      max_interval_ms: this.max_interval_ms,
      avg_frame_callbacks_ms: perWork(this.callbacks_ms),
      avg_render_ms: perWork(this.render_ms),
      avg_draw_calls: perWork(this.draw_calls),
      avg_triangles: perWork(this.triangles),
      avg_gpu_ms: this.gpu_frames > 0 ? this.gpu_ms / this.gpu_frames : null,
      programs_compiled: this.programs_compiled,
      spans: this.spans.sorted(limit),
      events: this.events.sorted(limit),
    };
  }

  public clear(): void {
    this.spans.clear();
    this.events.clear();
    this.frames = 0;
    this.long_frames = 0;
    this.max_interval_ms = 0;
    this.work_frames = 0;
    this.callbacks_ms = 0;
    this.render_ms = 0;
    this.draw_calls = 0;
    this.triangles = 0;
    this.programs_compiled = 0;
    this.gpu_frames = 0;
    this.gpu_ms = 0;
  }
}
