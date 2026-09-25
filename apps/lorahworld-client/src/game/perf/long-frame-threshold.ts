// long-frame-threshold.ts
//
// The interval above which a frame counts as dropped, tracking the display
// the game actually runs on: re-derived from the median of recent frames,
// often while warming up and then once a second or so. Pure.

import type { FrameRing } from "./frame-ring";
import {
  LONG_FRAME_MIN_MS,
  longFrameThresholdMs,
  percentileOfSorted,
} from "./frame-stats";

/** Frames between re-deriving the threshold once warmed up. */
const REFRESH_FRAMES = 60 as const satisfies number;
/**
 * Until the ring holds this many frames nothing is flagged, and the
 * threshold is re-derived this often — so a machine running at 30 fps is
 * not told its first frames were all dropped against a 60 fps guess.
 */
const WARMUP_FRAMES = 10 as const satisfies number;
/** Recent intervals the median is taken over. */
const SAMPLE_FRAMES = 240 as const satisfies number;

export class LongFrameThreshold {
  private threshold_ms: number = longFrameThresholdMs(1000 / 60);
  private frames_since_refresh = 0;

  public constructor(private readonly ring: FrameRing) {}

  public get ms(): number {
    return this.threshold_ms;
  }

  /** Whether a frame of `interval_ms` (not yet in the ring) is a dropped frame. */
  public isLong(interval_ms: number): boolean {
    return this.ring.length >= WARMUP_FRAMES && interval_ms > this.threshold_ms;
  }

  /** Call after each frame is pushed into the ring. */
  public afterFrame(): void {
    this.frames_since_refresh += 1;
    const every = this.ring.length < SAMPLE_FRAMES ? WARMUP_FRAMES : REFRESH_FRAMES;
    if (this.frames_since_refresh < every) {
      return;
    }
    this.frames_since_refresh = 0;
    const recent = this.ring.recentIntervals(SAMPLE_FRAMES).sort();
    this.threshold_ms =
      recent.length > 0 ? longFrameThresholdMs(percentileOfSorted(recent, 0.5)) : LONG_FRAME_MIN_MS;
  }
}
