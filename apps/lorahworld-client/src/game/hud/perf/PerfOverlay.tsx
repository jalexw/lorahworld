"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import usePerfOverlayStore from "@/stores/usePerfOverlayStore";
import {
  collectPerfContext,
  getFrameProfilerSnapshot,
  getPerformanceReport,
  measurePerf,
  resetFrameProfiler,
} from "@/game/perf/frame-profiler-instance";
import {
  stringifyPerformanceReport,
  type IFrameProfilerSnapshot,
} from "@/game/perf/performance-report";
import FrameTimeGraph from "./FrameTimeGraph";
import { formatMs } from "./perf-overlay-format";
import {
  DroppedFramesSection,
  FrameCostSection,
  LastSecondSection,
} from "./PerfOverlaySections";

/** How often the open overlay re-reads the profiler. */
const PERF_OVERLAY_POLL_MS = 250 as const satisfies number;
/** Polls between re-collecting the context (the scene walk and store counts). */
const CONTEXT_REFRESH_POLLS = 4 as const satisfies number;

/** The overlay's own cost shows up in its numbers under these labels. */
function takeSnapshot(context?: Record<string, unknown>): IFrameProfilerSnapshot {
  return measurePerf("perf.overlaySnapshot", () => getFrameProfilerSnapshot(context));
}

function downloadReport(json: string): void {
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `lorahworld-perf-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function OverlayButton({
  onClick,
  children,
}: {
  onClick: () => void;
  children: ReactNode;
}): ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded bg-white/15 px-1.5 py-0.5 hover:bg-white/25"
    >
      {children}
    </button>
  );
}

function PerfOverlayPanel(): ReactElement {
  const [snapshot, setSnapshot] = useState<IFrameProfilerSnapshot>(() => takeSnapshot());
  const [copied, setCopied] = useState<boolean>(false);
  const contextRef = useRef<Record<string, unknown> | null>(null);

  useEffect(() => {
    let polls = 0;
    const id = setInterval((): void => {
      if (!contextRef.current || polls % CONTEXT_REFRESH_POLLS === 0) {
        contextRef.current = measurePerf("perf.overlayContext", collectPerfContext);
      }
      polls += 1;
      setSnapshot(takeSnapshot(contextRef.current));
    }, PERF_OVERLAY_POLL_MS);
    return (): void => clearInterval(id);
  }, []);

  const copyReport = useCallback((): void => {
    const json = stringifyPerformanceReport(getPerformanceReport());
    navigator.clipboard
      ?.writeText(json)
      .then((): void => setCopied(true))
      .catch((): void => downloadReport(json));
  }, []);

  const { summary, window } = snapshot;
  return (
    <section
      aria-label="Performance overlay"
      className="absolute left-3 top-3 z-20 w-[26rem] max-w-[calc(100vw-1.5rem)] max-h-[calc(100vh-7.5rem)] overflow-hidden rounded bg-black/70 p-2 font-mono text-[10px] text-white/90 select-none pointer-events-none"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold">
          {window ? window.fps.toFixed(0) : "–"} fps{" "}
          <span className="font-normal text-white/70">
            p50 {formatMs(summary.p50_ms)} · p95 {formatMs(summary.p95_ms)} · p99{" "}
            {formatMs(summary.p99_ms)} · max {formatMs(summary.max_ms)} ms
          </span>
        </p>
        <div className="flex gap-1 pointer-events-auto">
          <OverlayButton onClick={copyReport}>{copied ? "Copied" : "Copy report"}</OverlayButton>
          <OverlayButton onClick={(): void => downloadReport(stringifyPerformanceReport(getPerformanceReport()))}>
            Save
          </OverlayButton>
          <OverlayButton
            onClick={(): void => {
              resetFrameProfiler();
              setCopied(false);
              setSnapshot(takeSnapshot());
            }}
          >
            Reset
          </OverlayButton>
        </div>
      </div>
      <div className="my-1">
        <FrameTimeGraph
          intervals={snapshot.recent_intervals}
          thresholdMs={snapshot.long_frame_threshold_ms}
          widthPx={400}
        />
      </div>
      <FrameCostSection snapshot={snapshot} />
      <LastSecondSection snapshot={snapshot} />
      <DroppedFramesSection snapshot={snapshot} now={performance.now()} />
      <p className="mt-1 text-white/40">
        F3 hides · Esc frees the mouse for the buttons · window.__lorahworldDebug.getPerformanceReport()
      </p>
    </section>
  );
}

/**
 * Frame pacing and hitch attribution, toggled with F3 or from the game
 * menu. The profiler records whether or not this is open; opening it only
 * starts reading (and turns on GPU timer queries).
 */
export default function PerfOverlay(): ReactNode {
  const open: boolean = usePerfOverlayStore((state) => state.open);
  if (!open) {
    return null;
  }
  return <PerfOverlayPanel />;
}
