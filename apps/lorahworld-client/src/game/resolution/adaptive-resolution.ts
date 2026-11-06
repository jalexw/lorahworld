// adaptive-resolution.ts
//
// The "Auto" resolution: which of the screen's pixel ratio steps
// (`lib/ResolutionScale.ts`, finest first) the game canvas draws at, from
// the frame profiler's one-second windows. It drops a step after a few slow
// seconds — under SLOW_FRACTION of the target frame rate while the frame
// loop's own CPU work leaves most of the frame idle, so the time is going
// to the GPU — and keeps the drop only if the next seconds really run
// faster: a frame rate capped by the browser (an iPhone in Low Power Mode
// runs at 30) or held down by the main thread does not care how many
// pixels are drawn, so a drop that did not help is undone and not tried
// again for a while (doubling each time). After a long comfortable stretch
// it tries a step finer, and steps back if that turns slow, again backing
// off. A window with a shader compile in it, or a gap (the tab hidden),
// says nothing about the pixels and is skipped. Pure: one call per window.

export interface IResolutionSample {
  /** Frames a second over the window. */
  fps: number;
  /** The frame loop's own CPU work a frame (useFrame callbacks + render submission), ms. */
  cpu_ms: number;
  /** A stall the pixels did not cause (a shader compile, a hidden tab): skip the window. */
  disturbed: boolean;
}

export interface IAdaptiveResolutionOptions {
  target_fps: number;
  /** Slower than this share of the target is slow. */
  slow_fraction: number;
  /** At least this share of the target is comfortable. */
  comfortable_fraction: number;
  /** CPU work above this share of the frame means the CPU, not the GPU, sets the pace. */
  cpu_bound_fraction: number;
  slow_windows_to_drop: number;
  comfortable_windows_to_raise: number;
  /** Windows skipped after a change while the new size settles. */
  settle_windows: number;
  /** Windows judged after a change. */
  verify_windows: number;
  /** How much faster a drop must make it to be kept. */
  min_gain: number;
  /** Windows before trying again after a change that did not work out (doubling, to the cap). */
  backoff_windows: number;
  max_backoff_windows: number;
}

export const DEFAULT_ADAPTIVE_RESOLUTION_OPTIONS: Readonly<IAdaptiveResolutionOptions> = {
  target_fps: 60,
  slow_fraction: 0.8,
  comfortable_fraction: 0.95,
  cpu_bound_fraction: 0.6,
  slow_windows_to_drop: 3,
  comfortable_windows_to_raise: 10,
  settle_windows: 1,
  verify_windows: 2,
  min_gain: 0.1,
  backoff_windows: 60,
  max_backoff_windows: 600,
};

type Phase =
  | { kind: "watching" }
  | { kind: "verifying"; direction: "drop" | "raise"; from: number; before_fps: number; seen: number[] };

export class AdaptiveResolution {
  private readonly options: IAdaptiveResolutionOptions;
  private current = 0;
  private windows = 0;
  private phase: Phase = { kind: "watching" };
  private settle = 0;
  private slow_streak: number[] = [];
  private comfortable_streak = 0;
  private drop_hold_until = 0;
  private raise_hold_until = 0;
  private drop_backoff: number;
  private raise_backoff: number;

  /** `steps`: how many pixel ratio steps there are (step 0 the finest). */
  public constructor(
    private readonly steps: number,
    options: Partial<IAdaptiveResolutionOptions> = {},
  ) {
    this.options = { ...DEFAULT_ADAPTIVE_RESOLUTION_OPTIONS, ...options };
    this.drop_backoff = this.options.backoff_windows;
    this.raise_backoff = this.options.backoff_windows;
  }

  /** The step drawn at now. */
  public get step(): number {
    return this.current;
  }

  /** Read one window; returns the step to draw at. */
  public observe(sample: IResolutionSample): number {
    this.windows++;
    if (sample.disturbed || !(sample.fps > 0)) {
      return this.current;
    }
    if (this.settle > 0) {
      this.settle--;
      return this.current;
    }
    if (this.phase.kind === "verifying") {
      this.verify(this.phase, sample.fps);
      return this.current;
    }
    this.watch(sample);
    return this.current;
  }

  private watch(sample: IResolutionSample): void {
    const { target_fps, slow_fraction, comfortable_fraction, cpu_bound_fraction } = this.options;
    const frame_ms: number = 1000 / sample.fps;
    const gpu_bound: boolean = sample.cpu_ms < cpu_bound_fraction * frame_ms;
    if (sample.fps < target_fps * slow_fraction && gpu_bound) {
      this.slow_streak.push(sample.fps);
    } else {
      this.slow_streak = [];
    }
    this.comfortable_streak = sample.fps >= target_fps * comfortable_fraction ? this.comfortable_streak + 1 : 0;
    if (
      this.slow_streak.length >= this.options.slow_windows_to_drop &&
      this.current < this.steps - 1 &&
      this.windows >= this.drop_hold_until
    ) {
      this.change("drop", this.current + 1, average(this.slow_streak));
    } else if (
      this.comfortable_streak >= this.options.comfortable_windows_to_raise &&
      this.current > 0 &&
      this.windows >= this.raise_hold_until
    ) {
      this.change("raise", this.current - 1, sample.fps);
    }
  }

  private change(direction: "drop" | "raise", to: number, before_fps: number): void {
    this.phase = { kind: "verifying", direction, from: this.current, before_fps, seen: [] };
    this.current = to;
    this.settle = this.options.settle_windows;
    this.slow_streak = [];
    this.comfortable_streak = 0;
  }

  private verify(phase: Extract<Phase, { kind: "verifying" }>, fps: number): void {
    phase.seen.push(fps);
    if (phase.seen.length < this.options.verify_windows) {
      return;
    }
    const after: number = average(phase.seen);
    this.phase = { kind: "watching" };
    const { min_gain, target_fps, slow_fraction, max_backoff_windows } = this.options;
    const failed: boolean =
      phase.direction === "drop" ? after < phase.before_fps * (1 + min_gain) : after < target_fps * slow_fraction;
    if (!failed) {
      return;
    }
    // Undo it, and leave that direction alone for a while
    this.current = phase.from;
    this.settle = this.options.settle_windows;
    if (phase.direction === "drop") {
      this.drop_hold_until = this.windows + this.drop_backoff;
      this.drop_backoff = Math.min(this.drop_backoff * 2, max_backoff_windows);
    } else {
      this.raise_hold_until = this.windows + this.raise_backoff;
      this.raise_backoff = Math.min(this.raise_backoff * 2, max_backoff_windows);
    }
  }
}

function average(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
}
