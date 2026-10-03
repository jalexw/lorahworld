// heavy-ticks.ts
//
// The heaviest ticks of a window, kept with their breakdown: the few ticks
// worth explaining when a window's p99 or max looks bad.

import type { HeavyTickRecord } from "@lorahworld/common/Perf";

export class HeavyTickList {
  private records: HeavyTickRecord[] = [];

  public constructor(private readonly capacity: number) {}

  /** Whether a tick this long would make the list (so a record is worth building). */
  public qualifies(duration_ms: number): boolean {
    if (this.capacity <= 0) {
      return false;
    }
    if (this.records.length < this.capacity) {
      return true;
    }
    return duration_ms > this.records[this.records.length - 1]!.duration_ms;
  }

  public offer(record: HeavyTickRecord): void {
    if (!this.qualifies(record.duration_ms)) {
      return;
    }
    this.records.push(record);
    this.records.sort((a, b) => b.duration_ms - a.duration_ms);
    if (this.records.length > this.capacity) {
      this.records.length = this.capacity;
    }
  }

  /** The kept ticks, heaviest first; empties the list. */
  public drain(): HeavyTickRecord[] {
    const records: HeavyTickRecord[] = this.records;
    this.records = [];
    return records;
  }
}
