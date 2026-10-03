// format-perf-report.ts
//
// Short human-readable lines for a performance report: what the server logs
// once a window and what the admin `/perf` command prints in the chat. The
// JSON report carries everything; these lines lead with the numbers that
// say whether the server is keeping up and, when it is not, what the
// slowest ticks were spending their time on.

import type {
  HeavyTickRecord,
  MainThreadPerfReport,
  PerfDurationSummary,
  PerfSpanStat,
  ServerPerfReport,
  WorldPerfReport,
} from "./perf-report";

export interface IFormatPerfReportOpts {
  /** Spans listed per report (by self time). */
  maxSpans?: number;
  /** Heaviest ticks broken down per world. */
  maxHeavyTicks?: number;
}

function ms(value: number): string {
  return value >= 10 ? value.toFixed(0) : value.toFixed(1);
}

function percentiles(summary: PerfDurationSummary): string {
  return `p50 ${ms(summary.p50_ms)} / p95 ${ms(summary.p95_ms)} / p99 ${ms(summary.p99_ms)} / max ${ms(summary.max_ms)} ms`;
}

/** The spans that took the most time of their own, heaviest first. */
export function topSpansBySelfTime(
  spans: readonly PerfSpanStat[],
  max: number,
): PerfSpanStat[] {
  return [...spans]
    .filter((span) => span.self_ms > 0)
    .sort((a, b) => b.self_ms - a.self_ms)
    .slice(0, max);
}

function describeSpans(spans: readonly PerfSpanStat[], max: number): string {
  const top = topSpansBySelfTime(spans, max);
  if (top.length === 0) {
    return "(nothing measured)";
  }
  return top
    .map((span) => `${span.label} ${ms(span.self_ms)}ms${span.calls > 1 ? ` (${span.calls}×, max ${ms(span.max_ms)})` : ""}`)
    .join(" · ");
}

function describeCounters(counters: Readonly<Record<string, number>>): string {
  const entries = Object.entries(counters).filter(([, n]) => n !== 0);
  return entries.length === 0
    ? ""
    : ` [${entries.map(([label, n]) => `${label}=${n}`).join(", ")}]`;
}

function describeHeavyTick(tick: HeavyTickRecord, maxSpans: number): string {
  return `  heaviest tick ${tick.server_tick}: ${ms(tick.duration_ms)}ms — ${describeSpans(tick.spans, maxSpans)}${describeCounters(tick.counters)}`;
}

export function formatWorldPerfReport(
  report: WorldPerfReport,
  { maxSpans = 6, maxHeavyTicks = 2 }: IFormatPerfReportOpts = {},
): string[] {
  const { world } = report;
  const seconds: number = report.window_ms / 1000;
  return [
    `[${report.world_id}] ${report.effective_tickrate.toFixed(1)} ticks/s (target ${report.tickrate}) over ${seconds.toFixed(0)}s · tick ${percentiles(report.tick)} · ${report.over_budget_ticks} over the ${ms(report.budget_ms)}ms budget`,
    `  tick interval ${percentiles(report.interval)} · input wait p95 ${ms(report.input_latency.p95_ms)} / max ${ms(report.input_latency.max_ms)} ms · ${world.players} players, ${world.mobs} mobs, ${world.chunks} chunks, ${world.terrains} terrains, ${world.blocks} blocks`,
    `  time by span: ${describeSpans(report.spans, maxSpans)}${describeCounters(report.counters)}`,
    ...report.heaviest_ticks
      .slice(0, maxHeavyTicks)
      .map((tick) => describeHeavyTick(tick, maxSpans)),
  ];
}

export function formatMainThreadPerfReport(
  report: MainThreadPerfReport,
  { maxSpans = 6 }: IFormatPerfReportOpts = {},
): string[] {
  return [
    `[main thread] event loop lag ${percentiles(report.event_loop_lag)} · ${report.sockets} sockets · ${report.pending_writes} pending db writes`,
    `  time by span: ${describeSpans(report.spans, maxSpans)}${describeCounters(report.counters)}`,
  ];
}

export function formatServerPerfReport(
  report: ServerPerfReport,
  opts: IFormatPerfReportOpts = {},
): string[] {
  const lines: string[] = [];
  if (report.main) {
    lines.push(...formatMainThreadPerfReport(report.main, opts));
  }
  for (const world of report.worlds) {
    lines.push(...formatWorldPerfReport(world, opts));
  }
  if (lines.length === 0) {
    lines.push("No performance window has completed yet.");
  }
  return lines;
}
