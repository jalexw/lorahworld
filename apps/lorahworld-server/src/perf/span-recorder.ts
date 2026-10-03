// span-recorder.ts
//
// Measures nested spans with an injected clock: each span's total time, and
// its self time (the total minus the spans measured inside it), handed to a
// callback as the span ends — even when the measured function throws.

import type { IPerfSink } from "@lorahworld/common/Perf";

export type TOnSpanMeasured = (label: string, total_ms: number, self_ms: number) => void;

export class SpanRecorder implements IPerfSink {
  // Time spent in child spans of each open span, innermost last
  private readonly childTime: number[] = [];

  public constructor(
    private readonly now: () => number,
    private readonly onSpan: TOnSpanMeasured,
    private readonly onCount: (label: string, n: number) => void,
  ) {}

  /** How many spans are open (0 between top-level spans). */
  public get depth(): number {
    return this.childTime.length;
  }

  public measure<T>(label: string, fn: () => T): T {
    this.childTime.push(0);
    const start: number = this.now();
    try {
      return fn();
    } finally {
      const total: number = this.now() - start;
      const children: number = this.childTime.pop() ?? 0;
      const parent: number = this.childTime.length - 1;
      if (parent >= 0) {
        this.childTime[parent]! += total;
      }
      this.onSpan(label, total, Math.max(0, total - children));
    }
  }

  public count(label: string, n: number): void {
    this.onCount(label, n);
  }
}
