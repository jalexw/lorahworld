// frame-ring.ts
//
// The last N frame intervals as parallel typed arrays, so recording a frame
// allocates nothing (a profiler that churns the garbage collector would
// cause the very hitches it is looking for). Pure.

/** Per-frame numbers the ring keeps. NaN means "not measured". */
export interface IFrameRingSample {
  /** Monotonic frame number (the profiler's own count). */
  frame: number;
  /** When the frame began (rAF timestamp, performance timeline ms). */
  start_ms: number;
  /** Time until the next frame began, ms. */
  interval_ms: number;
  /** CPU ms in R3F frame callbacks (useFrame subscribers). */
  frame_callbacks_ms: number;
  /** CPU ms inside the renderer's render call. */
  render_ms: number;
  /** GPU ms for the frame's render, when timer queries are available. */
  gpu_ms: number;
  draw_calls: number;
  triangles: number;
}

export class FrameRing {
  public readonly capacity: number;
  private readonly frame: Float64Array;
  private readonly start: Float64Array;
  private readonly interval: Float32Array;
  private readonly callbacks: Float32Array;
  private readonly render: Float32Array;
  private readonly gpu: Float32Array;
  private readonly calls: Float32Array;
  private readonly triangles: Float64Array;
  /** Next write slot. */
  private head = 0;
  private filled = 0;

  public constructor(capacity: number) {
    this.capacity = Math.max(1, Math.floor(capacity));
    this.frame = new Float64Array(this.capacity);
    this.start = new Float64Array(this.capacity);
    this.interval = new Float32Array(this.capacity);
    this.callbacks = new Float32Array(this.capacity);
    this.render = new Float32Array(this.capacity);
    this.gpu = new Float32Array(this.capacity);
    this.calls = new Float32Array(this.capacity);
    this.triangles = new Float64Array(this.capacity);
  }

  public get length(): number {
    return this.filled;
  }

  public push(sample: IFrameRingSample): void {
    const i = this.head;
    this.frame[i] = sample.frame;
    this.start[i] = sample.start_ms;
    this.interval[i] = sample.interval_ms;
    this.callbacks[i] = sample.frame_callbacks_ms;
    this.render[i] = sample.render_ms;
    this.gpu[i] = sample.gpu_ms;
    this.calls[i] = sample.draw_calls;
    this.triangles[i] = sample.triangles;
    this.head = (i + 1) % this.capacity;
    this.filled = Math.min(this.capacity, this.filled + 1);
  }

  /** Slot of the k-th most recent frame (0 = newest), or -1. */
  private slot(k: number): number {
    if (k < 0 || k >= this.filled) {
      return -1;
    }
    return (this.head - 1 - k + this.capacity * 2) % this.capacity;
  }

  /**
   * Fill in a GPU time that arrived after the frame was recorded (timer
   * queries resolve a few frames late). False once the frame has rotated out.
   */
  public setGpuMs(frame: number, gpu_ms: number): boolean {
    for (let k = 0; k < this.filled; k++) {
      const s = this.slot(k);
      const f = this.frame[s]!;
      if (f === frame) {
        this.gpu[s] = gpu_ms;
        return true;
      }
      if (f < frame) {
        return false;
      }
    }
    return false;
  }

  /** The newest `count` intervals, oldest first. */
  public recentIntervals(count: number = this.filled): Float32Array {
    const n = Math.min(count, this.filled);
    const out = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      out[n - 1 - k] = this.interval[this.slot(k)]!;
    }
    return out;
  }

  /** The newest `count` samples, oldest first (for reports; allocates). */
  public recentSamples(count: number = this.filled): IFrameRingSample[] {
    const n = Math.min(count, this.filled);
    const out: IFrameRingSample[] = [];
    for (let k = n - 1; k >= 0; k--) {
      const s = this.slot(k);
      out.push({
        frame: this.frame[s]!,
        start_ms: this.start[s]!,
        interval_ms: this.interval[s]!,
        frame_callbacks_ms: this.callbacks[s]!,
        render_ms: this.render[s]!,
        gpu_ms: this.gpu[s]!,
        draw_calls: this.calls[s]!,
        triangles: this.triangles[s]!,
      });
    }
    return out;
  }

  public clear(): void {
    this.head = 0;
    this.filled = 0;
  }
}
