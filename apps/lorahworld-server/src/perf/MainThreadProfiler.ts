// MainThreadProfiler.ts
//
// The main thread's half of the server's performance report: the spans it
// measures (socket event handlers, relaying each world's broadcasts out to
// its sockets), plain counts, and event loop lag samples, summed over a
// window. Pure apart from the injected clocks; the timers that sample lag
// and close windows live in ServerPerfMonitor.

import type { IPerfSink, MainThreadPerfReport } from "@lorahworld/common/Perf";
import { roundMs, summarizeDurations } from "./duration-summary";
import { CounterTable, SpanTable } from "./span-table";
import { SpanRecorder } from "./span-recorder";

export interface IMainThreadProfilerOpts {
  now: () => number;
  wallClock: () => number;
  countSockets: () => number;
  countPendingWrites: () => number;
  maxSpans?: number;
}

export class MainThreadProfiler implements IPerfSink {
  private readonly opts: IMainThreadProfilerOpts;
  private readonly recorder: SpanRecorder;
  private readonly spans = new SpanTable();
  private readonly counters = new CounterTable();
  private lagSamples: number[] = [];
  private windowStartedAt: number;
  private windowStartedAtWall: number;

  public constructor(opts: IMainThreadProfilerOpts) {
    this.opts = opts;
    this.recorder = new SpanRecorder(
      opts.now,
      (label, total, self) => this.spans.add(label, total, self),
      (label, n) => this.counters.add(label, n),
    );
    this.windowStartedAt = opts.now();
    this.windowStartedAtWall = opts.wallClock();
  }

  public measure<T>(label: string, fn: () => T): T {
    return this.recorder.measure(label, fn);
  }

  public count(label: string, n: number): void {
    this.recorder.count(label, n);
  }

  public recordEventLoopLag(lag_ms: number): void {
    this.lagSamples.push(lag_ms);
  }

  /** Summarize the window so far and start the next one. */
  public closeWindow(): MainThreadPerfReport {
    const end: number = this.opts.now();
    const report: MainThreadPerfReport = {
      window_started_at_ms: this.windowStartedAtWall,
      window_ms: roundMs(end - this.windowStartedAt),
      event_loop_lag: summarizeDurations(this.lagSamples),
      spans: this.spans.toStats(this.opts.maxSpans ?? 24),
      counters: this.counters.toRecord(),
      sockets: this.opts.countSockets(),
      pending_writes: this.opts.countPendingWrites(),
    };
    this.spans.clear();
    this.counters.clear();
    this.lagSamples = [];
    this.windowStartedAt = end;
    this.windowStartedAtWall = this.opts.wallClock();
    return report;
  }
}

export default MainThreadProfiler;
