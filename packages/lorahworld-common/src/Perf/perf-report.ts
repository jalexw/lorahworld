// perf-report.ts
//
// The server's performance reports, as the world workers build them, the
// main thread logs them and the admin `/perf` command shows them: one report
// per world (its game loop's ticks over the last window, what they spent
// their time on, the heaviest ticks broken down) and one for the main thread
// (socket handlers, relaying worker broadcasts to sockets, event loop lag).
// Durations are milliseconds.

import type { z as zod } from "zod";

export function createPerfDurationSummarySchema(z: typeof zod) {
  return z
    .object({
      count: z.number().int().nonnegative(),
      mean_ms: z.number().nonnegative(),
      p50_ms: z.number().nonnegative(),
      p95_ms: z.number().nonnegative(),
      p99_ms: z.number().nonnegative(),
      max_ms: z.number().nonnegative(),
    })
    .strict();
}
export type PerfDurationSummary = zod.infer<
  ReturnType<typeof createPerfDurationSummarySchema>
>;

/**
 * One measured label over a window (or a tick): `total_ms` includes the
 * spans nested inside it, `self_ms` excludes them — sum the self times to
 * attribute a tick without double counting.
 */
export function createPerfSpanStatSchema(z: typeof zod) {
  return z
    .object({
      label: z.string().min(1),
      calls: z.number().int().nonnegative(),
      total_ms: z.number().nonnegative(),
      self_ms: z.number().nonnegative(),
      max_ms: z.number().nonnegative(),
    })
    .strict();
}
export type PerfSpanStat = zod.infer<ReturnType<typeof createPerfSpanStatSchema>>;

/** One of a window's heaviest ticks, broken down. */
export function createHeavyTickRecordSchema(z: typeof zod) {
  return z
    .object({
      server_tick: z.number().int().nonnegative(),
      started_at_ms: z.number().nonnegative(),
      duration_ms: z.number().nonnegative(),
      /** Since the previous tick started (the loop's real pace). */
      interval_ms: z.number().nonnegative(),
      /** Heaviest first, by self time. */
      spans: z.array(createPerfSpanStatSchema(z)),
      counters: z.record(z.string(), z.number()),
    })
    .strict();
}
export type HeavyTickRecord = zod.infer<
  ReturnType<typeof createHeavyTickRecordSchema>
>;

/** How big the world a report covers was when the window closed. */
export function createWorldPerfContextSchema(z: typeof zod) {
  return z
    .object({
      players: z.number().int().nonnegative(),
      mobs: z.number().int().nonnegative(),
      projectiles: z.number().int().nonnegative(),
      dropped_items: z.number().int().nonnegative(),
      chunks: z.number().int().nonnegative(),
      terrains: z.number().int().nonnegative(),
      blocks: z.number().int().nonnegative(),
      growing_blocks: z.number().int().nonnegative(),
    })
    .strict();
}
export type WorldPerfContext = zod.infer<
  ReturnType<typeof createWorldPerfContextSchema>
>;

export function createWorldPerfReportSchema(z: typeof zod) {
  return z
    .object({
      world_id: z.string().min(1),
      window_started_at_ms: z.number().nonnegative(),
      window_ms: z.number().nonnegative(),
      tickrate: z.number().positive(),
      /** 1000 / tickrate: a tick longer than this delays the next one. */
      budget_ms: z.number().positive(),
      ticks: z.number().int().nonnegative(),
      /** Ticks actually run per second over the window. */
      effective_tickrate: z.number().nonnegative(),
      /** How long each tick's processing took. */
      tick: createPerfDurationSummarySchema(z),
      /** Time between consecutive tick starts. */
      interval: createPerfDurationSummarySchema(z),
      /**
       * How long a movement input waited between the main thread receiving
       * it from the socket and the tick that picked it up.
       */
      input_latency: createPerfDurationSummarySchema(z),
      over_budget_ticks: z.number().int().nonnegative(),
      /** Heaviest first, by total time over the window. */
      spans: z.array(createPerfSpanStatSchema(z)),
      counters: z.record(z.string(), z.number()),
      heaviest_ticks: z.array(createHeavyTickRecordSchema(z)),
      world: createWorldPerfContextSchema(z),
    })
    .strict();
}
export type WorldPerfReport = zod.infer<
  ReturnType<typeof createWorldPerfReportSchema>
>;

export function createMainThreadPerfReportSchema(z: typeof zod) {
  return z
    .object({
      window_started_at_ms: z.number().nonnegative(),
      window_ms: z.number().nonnegative(),
      /** How late the main thread's timers fired (blocked event loop). */
      event_loop_lag: createPerfDurationSummarySchema(z),
      /** Heaviest first, by total time over the window. */
      spans: z.array(createPerfSpanStatSchema(z)),
      counters: z.record(z.string(), z.number()),
      sockets: z.number().int().nonnegative(),
      /** Writes queued for Postgres and not yet settled, across worlds. */
      pending_writes: z.number().int().nonnegative(),
    })
    .strict();
}
export type MainThreadPerfReport = zod.infer<
  ReturnType<typeof createMainThreadPerfReportSchema>
>;

export function createServerPerfReportSchema(z: typeof zod) {
  return z
    .object({
      generated_at_ms: z.number().nonnegative(),
      main: createMainThreadPerfReportSchema(z).nullable(),
      worlds: z.array(createWorldPerfReportSchema(z)),
    })
    .strict();
}
export type ServerPerfReport = zod.infer<
  ReturnType<typeof createServerPerfReportSchema>
>;
