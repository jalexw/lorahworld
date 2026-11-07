// resolution-sample.ts
//
// What the "Auto" resolution (`adaptive-resolution.ts`) reads from one of
// the frame profiler's one-second windows: the frame rate, the frame loop's
// own CPU work a frame, and whether the window was disturbed by something
// the pixels did not cause — a shader compile, or a gap where the tab was
// hidden or the page stalled (a window that ran long). Pure.

import type { IProfilerWindowSummary } from "@/game/perf/profiler-window";

/** A window this much longer than a second had a gap in it. */
const GAP_WINDOW_MS = 1500 as const satisfies number;

/** Fewer frames than this in a window is a stall, not a frame rate. */
const MIN_WINDOW_FRAMES = 5 as const satisfies number;

export function resolutionSampleOf(window: IProfilerWindowSummary): {
  fps: number;
  cpu_ms: number;
  disturbed: boolean;
} {
  return {
    fps: window.fps,
    cpu_ms: window.avg_frame_callbacks_ms + window.avg_render_ms,
    disturbed:
      window.programs_compiled > 0 || window.duration_ms > GAP_WINDOW_MS || window.frames < MIN_WINDOW_FRAMES,
  };
}
