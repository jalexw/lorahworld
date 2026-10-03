// ServerPerfMonitor.ts
//
// The main thread's performance hub: profiles the main thread itself
// (installed as its perf sink; samples event loop lag; closes a window
// every report interval), keeps the latest report each world worker sent,
// logs the summaries when PERF_LOG_REPORTS is on, and answers the admin
// `/perf` command with everything at once.

import {
  formatMainThreadPerfReport,
  formatWorldPerfReport,
  setPerfSink,
  type IPerfSink,
  type MainThreadPerfReport,
  type ServerPerfReport,
  type WorldPerfReport,
} from "@lorahworld/common/Perf";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { IPerfReportingConfig } from "@/utils/perf-config";
import { MainThreadProfiler } from "./MainThreadProfiler";
import { startEventLoopLagSampler } from "./event-loop-lag";

/** What the `/perf` command reads. */
export interface IServerPerfReporter {
  report(): ServerPerfReport;
}

export interface IServerPerfMonitorOpts {
  settings: IPerfReportingConfig;
  logger: ILogger;
  countSockets: () => number;
  countPendingWrites: () => number;
  now?: () => number;
  wallClock?: () => number;
}

const EVENT_LOOP_LAG_SAMPLE_INTERVAL_MS = 50 as const satisfies number;
/** A world report older than this many windows is from a world that stopped. */
const STALE_AFTER_WINDOWS = 2.5 as const satisfies number;

export class ServerPerfMonitor implements IPerfSink, IServerPerfReporter {
  private readonly opts: IServerPerfMonitorOpts;
  private readonly wallClock: () => number;
  private readonly profiler: MainThreadProfiler;
  private readonly worldReports = new Map<string, { report: WorldPerfReport; received_at: number }>();
  private latestMain: MainThreadPerfReport | null = null;
  private stopTimers: (() => void) | null = null;

  public constructor(opts: IServerPerfMonitorOpts) {
    this.opts = opts;
    const now = opts.now ?? ((): number => performance.now());
    this.wallClock = opts.wallClock ?? Date.now;
    this.profiler = new MainThreadProfiler({
      now,
      wallClock: this.wallClock,
      countSockets: opts.countSockets,
      countPendingWrites: opts.countPendingWrites,
    });
  }

  /** Become the main thread's perf sink and start sampling. */
  public start(): void {
    if (this.stopTimers) {
      return;
    }
    setPerfSink(this);
    const stopLag = startEventLoopLagSampler({
      interval_ms: EVENT_LOOP_LAG_SAMPLE_INTERVAL_MS,
      now: (): number => performance.now(),
      onSample: (lag: number): void => this.profiler.recordEventLoopLag(lag),
    });
    const windowTimer = setInterval(
      (): void => this.closeMainWindow(),
      this.opts.settings.report_interval_ms,
    );
    (windowTimer as { unref?: () => void }).unref?.();
    this.stopTimers = (): void => {
      stopLag();
      clearInterval(windowTimer);
    };
  }

  public stop(): void {
    this.stopTimers?.();
    this.stopTimers = null;
    setPerfSink(null);
  }

  public measure<T>(label: string, fn: () => T): T {
    return this.profiler.measure(label, fn);
  }

  public count(label: string, n: number): void {
    this.profiler.count(label, n);
  }

  /** A world worker's report for its last window. */
  public onWorldReport(report: WorldPerfReport): void {
    this.worldReports.set(report.world_id, { report, received_at: this.wallClock() });
    if (this.opts.settings.log_reports) {
      for (const line of formatWorldPerfReport(report)) {
        this.opts.logger.log(`[perf] ${line}`);
      }
    }
  }

  public report(): ServerPerfReport {
    const now: number = this.wallClock();
    const staleAfter: number = this.opts.settings.report_interval_ms * STALE_AFTER_WINDOWS;
    const worlds: WorldPerfReport[] = [];
    for (const [world_id, entry] of this.worldReports) {
      if (now - entry.received_at > staleAfter) {
        this.worldReports.delete(world_id);
      } else {
        worlds.push(entry.report);
      }
    }
    worlds.sort((a, b) => a.world_id.localeCompare(b.world_id));
    return { generated_at_ms: now, main: this.latestMain, worlds };
  }

  private closeMainWindow(): void {
    this.latestMain = this.profiler.closeWindow();
    if (this.opts.settings.log_reports) {
      for (const line of formatMainThreadPerfReport(this.latestMain)) {
        this.opts.logger.log(`[perf] ${line}`);
      }
    }
  }
}

export default ServerPerfMonitor;
