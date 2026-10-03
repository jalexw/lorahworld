// span-table.ts
//
// Per-label totals of measured spans (calls, total time, self time, the
// longest single call) and plain counters, for one tick or one window.

import type { PerfSpanStat } from "@lorahworld/common/Perf";
import { roundMs } from "./duration-summary";

interface ISpanRow {
  calls: number;
  total_ms: number;
  self_ms: number;
  max_ms: number;
}

export class SpanTable {
  private readonly rows = new Map<string, ISpanRow>();

  public get size(): number {
    return this.rows.size;
  }

  public add(label: string, total_ms: number, self_ms: number): void {
    const row = this.rows.get(label);
    if (row) {
      row.calls += 1;
      row.total_ms += total_ms;
      row.self_ms += self_ms;
      row.max_ms = Math.max(row.max_ms, total_ms);
    } else {
      this.rows.set(label, { calls: 1, total_ms, self_ms, max_ms: total_ms });
    }
  }

  public clear(): void {
    this.rows.clear();
  }

  /** Rows heaviest first by total (or self) time, at most `max` of them. */
  public toStats(
    max: number = Number.POSITIVE_INFINITY,
    by: "total_ms" | "self_ms" = "total_ms",
  ): PerfSpanStat[] {
    return [...this.rows.entries()]
      .map(([label, row]): PerfSpanStat => ({
        label,
        calls: row.calls,
        total_ms: roundMs(row.total_ms),
        self_ms: roundMs(row.self_ms),
        max_ms: roundMs(row.max_ms),
      }))
      .sort((a, b) => b[by] - a[by])
      .slice(0, max);
  }
}

export class CounterTable {
  private readonly counts = new Map<string, number>();

  public add(label: string, n: number): void {
    this.counts.set(label, (this.counts.get(label) ?? 0) + n);
  }

  public clear(): void {
    this.counts.clear();
  }

  public toRecord(): Record<string, number> {
    return Object.fromEntries(this.counts);
  }
}
