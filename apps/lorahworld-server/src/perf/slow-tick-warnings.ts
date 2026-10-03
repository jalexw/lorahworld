// slow-tick-warnings.ts
//
// Rate-limits the warning a world logs when a tick runs over budget: the
// first slow tick warns at once with its breakdown, later ones within the
// interval are only counted and mentioned by the next warning — a world
// stuck over budget warns every interval instead of 40 times a second.

import type { HeavyTickRecord } from "@lorahworld/common/Perf";
import { topSpansBySelfTime } from "@lorahworld/common/Perf";

export class SlowTickWarningLimiter {
  private lastWarnedAt: number | null = null;
  private suppressed = 0;

  public constructor(
    private readonly interval_ms: number,
    private readonly now: () => number,
  ) {}

  /** Whether to warn about this slow tick now, and how many went unmentioned before it. */
  public offer(): { warn: boolean; suppressed: number } {
    const now: number = this.now();
    if (this.lastWarnedAt !== null && now - this.lastWarnedAt < this.interval_ms) {
      this.suppressed += 1;
      return { warn: false, suppressed: this.suppressed };
    }
    const suppressed: number = this.suppressed;
    this.lastWarnedAt = now;
    this.suppressed = 0;
    return { warn: true, suppressed };
  }
}

export function describeSlowTick(
  world_id: string,
  tick: HeavyTickRecord,
  budget_ms: number,
  suppressed: number,
): string {
  const spans: string = topSpansBySelfTime(tick.spans, 5)
    .map((span) => `${span.label} ${span.self_ms.toFixed(1)}ms`)
    .join(", ");
  const counters: string = Object.entries(tick.counters)
    .map(([label, n]) => `${label}=${n}`)
    .join(", ");
  const others: string =
    suppressed > 0 ? ` (+${suppressed} more slow ticks since the last warning)` : "";
  return `[${world_id}] Can't keep up! Tick ${tick.server_tick} took ${tick.duration_ms.toFixed(1)}ms (budget ${budget_ms.toFixed(1)}ms): ${spans || "nothing measured"}${counters ? ` [${counters}]` : ""}${others}`;
}
