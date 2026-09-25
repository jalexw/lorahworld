"use client";

import { useEffect, useRef, type ReactElement } from "react";

export interface FrameTimeGraphProps {
  /** Frame intervals, oldest first. */
  intervals: Float32Array;
  /** Frames above this are drawn as drops. */
  thresholdMs: number;
  widthPx?: number;
  heightPx?: number;
}

/**
 * Interval (ms) at the top of the graph — twice the long-frame threshold,
 * so drops stand out on a slow machine as well as a fast one; taller frames
 * are clipped.
 */
export function frameTimeGraphCeilingMs(thresholdMs: number): number {
  return Math.min(250, Math.max(50, thresholdMs * 2));
}

/**
 * A bar per frame (newest on the right): green within the long-frame
 * threshold, red above it, with guide lines at 60 fps and the threshold.
 * Redrawn whenever the overlay polls, not per frame.
 */
export default function FrameTimeGraph({
  intervals,
  thresholdMs,
  widthPx = 240,
  heightPx = 48,
}: FrameTimeGraphProps): ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) {
      return;
    }
    const ceiling = frameTimeGraphCeilingMs(thresholdMs);
    const yFor = (ms: number): number =>
      heightPx - (Math.min(ms, ceiling) / ceiling) * heightPx;
    context.clearRect(0, 0, widthPx, heightPx);
    const barWidth = widthPx / Math.max(1, intervals.length);
    for (let i = 0; i < intervals.length; i++) {
      const ms = intervals[i]!;
      context.fillStyle = ms > thresholdMs ? "#f87171" : "#4ade80";
      const y = yFor(ms);
      context.fillRect(i * barWidth, y, Math.max(1, barWidth - 0.25), heightPx - y);
    }
    const guide = (ms: number, color: string): void => {
      context.fillStyle = color;
      context.fillRect(0, Math.round(yFor(ms)), widthPx, 1);
    };
    guide(1000 / 60, "rgba(255,255,255,0.35)");
    guide(thresholdMs, "rgba(248,113,113,0.6)");
  }, [intervals, thresholdMs, widthPx, heightPx]);

  return (
    <canvas
      ref={canvasRef}
      width={widthPx}
      height={heightPx}
      aria-label="Frame time graph"
      className="block rounded bg-black/40"
      style={{ width: widthPx, height: heightPx }}
    />
  );
}
