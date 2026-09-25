// long-frame-log.ts
//
// The most recent dropped frames, each with everything that was measured
// while it was on screen, plus the browser's own long-task attribution
// (Long Animation Frames / Long Tasks), which arrives asynchronously and is
// matched to frames by time. Pure.

import type { ISpanStat } from "./span-stat-table";

/** What the frame itself cost on the CPU (and GPU) inside the R3F loop. */
export interface IFrameWorkSample {
  /** CPU ms in useFrame subscribers (character controllers, mobs, camera...). */
  frame_callbacks_ms: number;
  /** CPU ms inside the renderer's render call (culling, uniforms, draw submission, shader compiles). */
  render_ms: number;
  draw_calls: number;
  triangles: number;
  /** Shader programs compiled while rendering this frame (each one is a stall). */
  programs_compiled: number;
  /** Live GPU geometries / textures after the frame (jumps mean uploads). */
  geometries: number;
  textures: number;
}

/** One script the browser blamed for a long animation frame / long task. */
export interface ILongTaskScript {
  /** e.g. "user-callback", "event-listener", "resolve-promise". */
  invoker_type: string;
  /** e.g. "FrameRequestCallback", "MessagePort.onmessage", "WebSocket.onmessage". */
  invoker: string;
  source: string;
  duration_ms: number;
  forced_style_and_layout_ms: number;
}

/** A browser-reported long task or long animation frame. */
export interface ILongTaskAttribution {
  kind: "long-animation-frame" | "longtask";
  start_ms: number;
  duration_ms: number;
  /** LoAF only: the part of the frame that blocked input (beyond 50 ms). */
  blocking_ms: number | null;
  /** LoAF only: time from the frame's start to its rendering phase. */
  render_start_offset_ms: number | null;
  scripts: ILongTaskScript[];
}

export interface ILongFrameRecord {
  frame: number;
  /** When the dropped frame began (performance timeline ms). */
  start_ms: number;
  /** How long it stayed on screen. */
  interval_ms: number;
  /** The long-frame threshold in force at the time. */
  threshold_ms: number;
  /** The R3F loop's own work for the frame, if it ran. */
  work: IFrameWorkSample | null;
  gpu_ms: number | null;
  /** Everything measured during the interval, heaviest first. */
  spans: ISpanStat[];
  /**
   * Interval time no top-level measurement covers: idle/vsync wait, garbage
   * collection, style/layout/paint, GPU back-pressure, uninstrumented code.
   */
  unattributed_ms: number;
  events: { label: string; count: number }[];
  long_tasks: ILongTaskAttribution[];
}

export function doTimeRangesOverlap(
  a_start: number,
  a_duration: number,
  b_start: number,
  b_duration: number,
): boolean {
  return a_start < b_start + b_duration && b_start < a_start + a_duration;
}

export class LongFrameLog {
  private readonly records: ILongFrameRecord[] = [];
  /** Browser long tasks seen recently, whether or not they matched a frame. */
  private readonly tasks: ILongTaskAttribution[] = [];

  public constructor(
    private readonly capacity: number = 50,
    private readonly task_capacity: number = 50,
  ) {}

  public push(record: ILongFrameRecord): void {
    // A long task can be reported before the frame it delayed closes.
    for (const task of this.tasks) {
      if (
        doTimeRangesOverlap(task.start_ms, task.duration_ms, record.start_ms, record.interval_ms)
      ) {
        record.long_tasks.push(task);
      }
    }
    this.records.push(record);
    if (this.records.length > this.capacity) {
      this.records.shift();
    }
  }

  /** Attach a browser long task to every recorded long frame it overlaps. */
  public attachLongTask(task: ILongTaskAttribution): void {
    this.tasks.push(task);
    if (this.tasks.length > this.task_capacity) {
      this.tasks.shift();
    }
    for (const record of this.records) {
      if (
        doTimeRangesOverlap(task.start_ms, task.duration_ms, record.start_ms, record.interval_ms) &&
        !record.long_tasks.includes(task)
      ) {
        record.long_tasks.push(task);
      }
    }
  }

  /** Attach a GPU time that resolved after the frame was logged. */
  public setGpuMs(frame: number, gpu_ms: number): void {
    for (let i = this.records.length - 1; i >= 0; i--) {
      const record = this.records[i]!;
      if (record.frame === frame) {
        record.gpu_ms = gpu_ms;
        return;
      }
    }
  }

  /** The newest `limit` records, newest first. */
  public recent(limit: number = this.capacity): ILongFrameRecord[] {
    return this.records.slice(-limit).reverse();
  }

  public recentLongTasks(limit: number = this.task_capacity): ILongTaskAttribution[] {
    return this.tasks.slice(-limit).reverse();
  }

  public get length(): number {
    return this.records.length;
  }

  public clear(): void {
    this.records.length = 0;
    this.tasks.length = 0;
  }
}
