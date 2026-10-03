// WorldLoopProfiler.ts
//
// The profiler a world worker attaches to its game loop: a TickProfiler
// whose window reports go to the main thread, whose over-budget ticks are
// warned about (rate-limited, with what they spent their time on), and
// which reads the world's size from the loop's state as a window closes.

import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { WorldPerfReport } from "@lorahworld/common/Perf";
import type { IGameLoopProfiler } from "@/game-loop/IGameLoopProfiler";
import type { IPerfReportingConfig } from "@/utils/perf-config";
import { TickProfiler } from "./TickProfiler";
import { SlowTickWarningLimiter, describeSlowTick } from "./slow-tick-warnings";
import { worldPerfContextOf } from "./world-perf-context";

export interface IWorldLoopProfilerOpts {
  world_id: string;
  tickrate: number;
  settings: IPerfReportingConfig;
  onReport: (report: WorldPerfReport) => void;
  warn: (message: string) => void;
  now?: () => number;
  wallClock?: () => number;
}

export class WorldLoopProfiler implements IGameLoopProfiler {
  private readonly ticks: TickProfiler;

  public constructor({
    world_id,
    tickrate,
    settings,
    onReport,
    warn,
    now = (): number => performance.now(),
    wallClock = Date.now,
  }: IWorldLoopProfilerOpts) {
    const limiter = new SlowTickWarningLimiter(
      settings.slow_tick_warning_interval_ms,
      wallClock,
    );
    this.ticks = new TickProfiler({
      world_id,
      tickrate,
      window_ms: settings.report_interval_ms,
      now,
      wallClock,
      onReport,
      onSlowTick: (tick, budget_ms): void => {
        const { warn: shouldWarn, suppressed } = limiter.offer();
        if (shouldWarn) {
          warn(describeSlowTick(world_id, tick, budget_ms, suppressed));
        }
      },
    });
  }

  public measure<T>(label: string, fn: () => T): T {
    return this.ticks.measure(label, fn);
  }

  public count(label: string, n: number): void {
    this.ticks.count(label, n);
  }

  public noteInputReceived(received_at_wall_ms: number): void {
    this.ticks.noteInputReceived(received_at_wall_ms);
  }

  public beginTick(server_tick: number): void {
    this.ticks.beginTick(server_tick);
  }

  public endTick(state: ILorahworldServerGameState): void {
    this.ticks.endTick(() => worldPerfContextOf(state));
  }
}

export default WorldLoopProfiler;
