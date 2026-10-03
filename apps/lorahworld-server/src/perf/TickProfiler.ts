// TickProfiler.ts
//
// A world's game loop profiler: brackets every tick, records the spans and
// counts measured inside it (by the tick pipeline and, through the common
// package's perf sink, by the shared simulation and terrain code), and once
// a window closes hands back a WorldPerfReport — tick durations, the loop's
// real pace (intervals between tick starts), how long movement inputs
// waited for a tick, per-label totals and the heaviest ticks broken down.
//
// Pure apart from its injected clocks: `now` times spans (monotonic ms),
// `wallClock` stamps reports and ages inputs against the main thread's
// receive stamps (Date.now() is shared across threads).

import type {
  HeavyTickRecord,
  IPerfSink,
  WorldPerfContext,
  WorldPerfReport,
} from "@lorahworld/common/Perf";
import { roundMs, summarizeDurations } from "./duration-summary";
import { CounterTable, SpanTable } from "./span-table";
import { SpanRecorder } from "./span-recorder";
import { HeavyTickList } from "./heavy-ticks";

export interface ITickProfilerOpts {
  world_id: string;
  tickrate: number;
  window_ms: number;
  now: () => number;
  wallClock: () => number;
  onReport: (report: WorldPerfReport) => void;
  /** A tick ran longer than the tick budget (1000 / tickrate). */
  onSlowTick?: (tick: HeavyTickRecord, budget_ms: number) => void;
  maxSpans?: number;
  maxHeavyTicks?: number;
  maxSpansPerTick?: number;
}

/** Inputs aged per window at most; the rest are counted, not kept. */
const MAX_INPUT_LATENCY_SAMPLES = 20_000 as const satisfies number;

export class TickProfiler implements IPerfSink {
  private readonly opts: ITickProfilerOpts;
  private readonly budget_ms: number;
  private readonly recorder: SpanRecorder;
  private readonly tickSpans = new SpanTable();
  private readonly tickCounters = new CounterTable();
  private readonly windowSpans = new SpanTable();
  private readonly windowCounters = new CounterTable();
  private readonly heavyTicks: HeavyTickList;
  private tickDurations: number[] = [];
  private tickIntervals: number[] = [];
  private inputLatencies: number[] = [];
  private pendingInputStamps: number[] = [];
  private overBudgetTicks = 0;
  private windowStartedAt: number;
  private windowStartedAtWall: number;
  private tickStartedAt: number | null = null;
  private tickNumber = 0;
  private lastTickStartedAt: number | null = null;
  private lastInterval = 0;

  public constructor(opts: ITickProfilerOpts) {
    this.opts = opts;
    this.budget_ms = 1000 / opts.tickrate;
    this.heavyTicks = new HeavyTickList(opts.maxHeavyTicks ?? 5);
    this.recorder = new SpanRecorder(
      opts.now,
      (label, total, self) => {
        this.windowSpans.add(label, total, self);
        if (this.tickStartedAt !== null) {
          this.tickSpans.add(label, total, self);
        }
      },
      (label, n) => {
        this.windowCounters.add(label, n);
        if (this.tickStartedAt !== null) {
          this.tickCounters.add(label, n);
        }
      },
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

  /** A movement input reached the worker, stamped when the main thread received it. */
  public noteInputReceived(received_at_wall_ms: number): void {
    this.pendingInputStamps.push(received_at_wall_ms);
  }

  public beginTick(server_tick: number): void {
    const start: number = this.opts.now();
    this.tickStartedAt = start;
    this.tickNumber = server_tick;
    this.lastInterval = this.lastTickStartedAt === null ? 0 : start - this.lastTickStartedAt;
    if (this.lastTickStartedAt !== null) {
      this.tickIntervals.push(this.lastInterval);
    }
    this.lastTickStartedAt = start;
    // The inputs that arrived since the last tick are picked up by this one
    const wall: number = this.opts.wallClock();
    for (const stamp of this.pendingInputStamps) {
      if (this.inputLatencies.length < MAX_INPUT_LATENCY_SAMPLES) {
        this.inputLatencies.push(Math.max(0, wall - stamp));
      }
    }
    this.pendingInputStamps.length = 0;
  }

  /**
   * Close the current tick; closes the window too once it has run its
   * length, reading the world's size from `context` only then.
   */
  public endTick(context: () => WorldPerfContext): void {
    if (this.tickStartedAt === null) {
      return;
    }
    const end: number = this.opts.now();
    const duration: number = end - this.tickStartedAt;
    this.tickDurations.push(duration);
    const overBudget: boolean = duration > this.budget_ms;
    if (overBudget) {
      this.overBudgetTicks += 1;
    }
    if (overBudget || this.heavyTicks.qualifies(duration)) {
      const record: HeavyTickRecord = {
        server_tick: this.tickNumber,
        started_at_ms: this.opts.wallClock() - duration,
        duration_ms: roundMs(duration),
        interval_ms: roundMs(this.lastInterval),
        spans: this.tickSpans.toStats(this.opts.maxSpansPerTick ?? 8, "self_ms"),
        counters: this.tickCounters.toRecord(),
      };
      this.heavyTicks.offer(record);
      if (overBudget) {
        this.opts.onSlowTick?.(record, this.budget_ms);
      }
    }
    this.tickSpans.clear();
    this.tickCounters.clear();
    this.tickStartedAt = null;
    if (end - this.windowStartedAt >= this.opts.window_ms) {
      this.closeWindow(end, context());
    }
  }

  /** Close the window now (a benchmark's end), if it has seen a tick. */
  public flush(world: WorldPerfContext): void {
    if (this.tickDurations.length > 0) {
      this.closeWindow(this.opts.now(), world);
    }
  }

  private closeWindow(end: number, world: WorldPerfContext): void {
    const window_ms: number = end - this.windowStartedAt;
    const report: WorldPerfReport = {
      world_id: this.opts.world_id,
      window_started_at_ms: this.windowStartedAtWall,
      window_ms: roundMs(window_ms),
      tickrate: this.opts.tickrate,
      budget_ms: roundMs(this.budget_ms),
      ticks: this.tickDurations.length,
      effective_tickrate:
        window_ms > 0 ? roundMs((this.tickDurations.length * 1000) / window_ms) : 0,
      tick: summarizeDurations(this.tickDurations),
      interval: summarizeDurations(this.tickIntervals),
      input_latency: summarizeDurations(this.inputLatencies),
      over_budget_ticks: this.overBudgetTicks,
      spans: this.windowSpans.toStats(this.opts.maxSpans ?? 24),
      counters: this.windowCounters.toRecord(),
      heaviest_ticks: this.heavyTicks.drain(),
      world,
    };
    this.windowSpans.clear();
    this.windowCounters.clear();
    this.tickDurations = [];
    this.tickIntervals = [];
    this.inputLatencies = [];
    this.overBudgetTicks = 0;
    this.windowStartedAt = end;
    this.windowStartedAtWall = this.opts.wallClock();
    this.opts.onReport(report);
  }
}

export default TickProfiler;
