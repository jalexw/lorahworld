// perf-config.ts
//
// How the server reports on its own performance (see the
// `server-performance` skill): how long each report window runs, and
// whether every window's summary is logged. Slow-tick warnings are always
// on (rate-limited); the summaries are opt-in because they log every window
// for every running world.

export interface IPerfReportingConfig {
  /** Length of a report window: each world and the main thread report once per window. */
  report_interval_ms: number;
  /** Log every window's summary (`PERF_LOG_REPORTS`), not just slow ticks. */
  log_reports: boolean;
  /** Minimum time between two slow-tick warnings from one world. */
  slow_tick_warning_interval_ms: number;
}

export const DEFAULT_PERF_REPORT_INTERVAL_SECONDS = 10 as const satisfies number;
const MAX_PERF_REPORT_INTERVAL_SECONDS = 3_600 as const satisfies number;
const SLOW_TICK_WARNING_INTERVAL_MS = 10_000 as const satisfies number;

/** Pure: read the perf reporting settings out of an environment. */
export function parsePerfReportingConfig(
  env: Readonly<Record<string, string | undefined>>,
): IPerfReportingConfig {
  let seconds: number = DEFAULT_PERF_REPORT_INTERVAL_SECONDS;
  const raw: string | undefined = env.PERF_REPORT_INTERVAL_SECONDS?.trim();
  if (raw) {
    const parsed: number = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > MAX_PERF_REPORT_INTERVAL_SECONDS) {
      throw new TypeError(
        `Environment variable 'PERF_REPORT_INTERVAL_SECONDS' must be a number of seconds between 1 and ${MAX_PERF_REPORT_INTERVAL_SECONDS}!`,
      );
    }
    seconds = parsed;
  }
  return {
    report_interval_ms: seconds * 1000,
    log_reports: env.PERF_LOG_REPORTS?.trim().toLowerCase() === "true",
    slow_tick_warning_interval_ms: SLOW_TICK_WARNING_INTERVAL_MS,
  };
}
