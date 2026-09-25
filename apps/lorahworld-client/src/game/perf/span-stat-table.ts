// span-stat-table.ts
//
// Accumulates named timings ("spans") and event counts: total time, how
// many times, and the single worst occurrence. The profiler keeps one table
// per frame interval, one per one-second window and one since the last
// reset. Pure.

export interface ISpanStat {
  label: string;
  /** Total milliseconds recorded under the label. */
  ms: number;
  /** Occurrences. */
  count: number;
  /** The single longest occurrence, milliseconds. */
  max_ms: number;
}

export class SpanStatTable {
  private readonly stats = new Map<string, ISpanStat>();

  public add(label: string, ms: number): void {
    const stat = this.stats.get(label);
    if (stat) {
      stat.ms += ms;
      stat.count += 1;
      if (ms > stat.max_ms) {
        stat.max_ms = ms;
      }
      return;
    }
    this.stats.set(label, { label, ms, count: 1, max_ms: ms });
  }

  /** Merge another table's totals into this one. */
  public addAll(other: SpanStatTable): void {
    for (const stat of other.stats.values()) {
      const own = this.stats.get(stat.label);
      if (own) {
        own.ms += stat.ms;
        own.count += stat.count;
        own.max_ms = Math.max(own.max_ms, stat.max_ms);
      } else {
        this.stats.set(stat.label, { ...stat });
      }
    }
  }

  public get size(): number {
    return this.stats.size;
  }

  public clear(): void {
    this.stats.clear();
  }

  /** Copies of the stats, heaviest total first (ties by label). */
  public sorted(limit: number = Infinity): ISpanStat[] {
    return [...this.stats.values()]
      .sort((a, b) => b.ms - a.ms || a.label.localeCompare(b.label))
      .slice(0, limit)
      .map((stat) => ({ ...stat }));
  }
}

/** Occurrence counters keyed by label (socket events received, etc.). */
export class EventCountTable {
  private readonly counts = new Map<string, number>();

  public add(label: string, count: number = 1): void {
    this.counts.set(label, (this.counts.get(label) ?? 0) + count);
  }

  public addAll(other: EventCountTable): void {
    for (const [label, count] of other.counts) {
      this.add(label, count);
    }
  }

  public clear(): void {
    this.counts.clear();
  }

  /** Most frequent first (ties by label). */
  public sorted(limit: number = Infinity): { label: string; count: number }[] {
    return [...this.counts.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
      .slice(0, limit);
  }
}
